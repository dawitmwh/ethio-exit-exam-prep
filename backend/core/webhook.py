from rest_framework.views import APIView
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from django.db import transaction
from core.models import Transaction
from core.services import verify_chapa_payment
import logging

logger = logging.getLogger(__name__)


class ChapaWebhookView(APIView):
    """
    Chapa callback / webhook handler.

    Chapa may hit callback_url with GET query params (trx_ref, status)
    or POST JSON. We only credit seats when:
      1. Transaction exists and is still PENDING
      2. Status from Chapa is success (or verify API confirms success)
    """
    permission_classes = [AllowAny]

    def get(self, request):
        return self.handle_webhook(request)

    def post(self, request):
        return self.handle_webhook(request)

    def handle_webhook(self, request):
        tx_ref = (
            request.query_params.get('trx_ref')
            or request.query_params.get('tx_ref')
            or request.data.get('tx_ref')
            or request.data.get('trx_ref')
        )
        raw_status = (
            request.query_params.get('status')
            or request.data.get('status')
            or ''
        )
        raw_status = str(raw_status).lower().strip()

        logger.info('Chapa webhook: tx_ref=%s status=%s', tx_ref, raw_status)

        if not tx_ref:
            return Response({'status': 'acknowledged', 'detail': 'no tx_ref'}, status=200)

        # Prefer unscoped manager if present (multi-tenant safety)
        manager = getattr(Transaction, 'unscoped_objects', Transaction.objects)
        transaction_obj = manager.filter(tx_ref=tx_ref).first()

        if not transaction_obj:
            logger.warning('Chapa webhook: unknown tx_ref %s', tx_ref)
            return Response({'status': 'acknowledged', 'detail': 'unknown ref'}, status=200)

        # Already processed — idempotent
        if transaction_obj.status == 'SUCCESS':
            return Response({'status': 'success', 'detail': 'already credited'}, status=200)

        if transaction_obj.status not in ('PENDING', 'pending'):
            return Response({'status': 'acknowledged', 'detail': f'status={transaction_obj.status}'}, status=200)

        # Determine success: trust explicit failure; otherwise verify with Chapa API
        is_success = raw_status in ('success', 'successful')
        is_failed = raw_status in ('failed', 'cancelled', 'canceled', 'timeout')

        if not is_success and not is_failed:
            # Callback without clear status — verify with Chapa
            verified = verify_chapa_payment(tx_ref)
            v_status = str(verified.get('status', '')).lower()
            v_data_status = ''
            if isinstance(verified.get('data'), dict):
                v_data_status = str(verified['data'].get('status', '')).lower()
            is_success = v_status == 'success' and v_data_status in ('success', 'successful', '')
            if v_status == 'success' and not v_data_status:
                is_success = True
            is_failed = v_status == 'failed' or v_data_status in ('failed', 'cancelled')

        if is_failed:
            transaction_obj.status = 'FAILED'
            transaction_obj.save(update_fields=['status'])
            logger.info('Chapa webhook: marked FAILED for %s', tx_ref)
            return Response({'status': 'failed'}, status=200)

        if not is_success:
            # Still pending / unknown — do not credit
            return Response({'status': 'acknowledged', 'detail': 'not successful yet'}, status=200)

        with transaction.atomic():
            # Re-fetch under lock to avoid double-credit
            locked = manager.select_for_update().filter(pk=transaction_obj.pk).first()
            if not locked or locked.status == 'SUCCESS':
                return Response({'status': 'success', 'detail': 'already credited'}, status=200)

            locked.status = 'SUCCESS'
            locked.save(update_fields=['status'])

            university = locked.university
            if university is not None:
                university.voucher_balance = (university.voucher_balance or 0) + (
                    locked.credits_purchased or 0
                )
                university.save(update_fields=['voucher_balance'])
                logger.info(
                    'Chapa SUCCESS: %s balance now %s',
                    university.name,
                    university.voucher_balance,
                )
                # Auto-unlock all master Exam Books so Content Factory is not empty
                try:
                    from core.models import ExamBook, UniversityBookSubscription
                    for book in ExamBook.objects.all():
                        UniversityBookSubscription.objects.get_or_create(
                            university=university, book=book
                        )
                    logger.info('Auto-subscribed %s to available exam books', university.slug)
                except Exception as e:
                    logger.exception('Auto-subscribe failed: %s', e)

        return Response({'status': 'success'}, status=200)
