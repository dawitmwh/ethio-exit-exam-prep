import requests
import uuid
from django.conf import settings


CHAPA_URL = getattr(
    settings,
    'CHAPA_URL',
    'https://api.chapa.co/v1/transaction/initialize',
)
CHAPA_VERIFY_URL = 'https://api.chapa.co/v1/transaction/verify'


def _clean_secret():
    raw = getattr(settings, 'CHAPA_SECRET_KEY', '') or ''
    return str(raw).replace("'", "").replace('"', '').strip()


def _base_api_url():
    """Public API origin used for callback_url (must be reachable by Chapa)."""
    base = getattr(settings, 'BASE_URL_DOMAIN', '') or ''
    base = str(base).strip().replace('BASE_URL_DOMAIN=', '')
    if not base:
        base = 'http://127.0.0.1:8000'
    if not base.startswith('http'):
        base = f'https://{base}'
    return base.rstrip('/')


def _strip_scheme(url_or_host: str) -> str:
    """Remove http(s):// so we never build slug.https://host."""
    s = (url_or_host or '').strip()
    s = s.replace('BASE_URL_DOMAIN=', '').replace('FRONTEND_BASE_DOMAIN=', '')
    for prefix in ('https://', 'http://'):
        if s.lower().startswith(prefix):
            s = s[len(prefix):]
    return s.rstrip('/')


def build_tenant_portal_url(slug: str, path: str = '/login', request=None) -> str:
    """
    Correct tenant portal URL.

    Fixes: xyz-college.https://ethioexitexamprep.xyz/login
    when FRONTEND_BASE_DOMAIN includes a scheme.
    """
    slug = (slug or 'app').strip().lower()
    if not path.startswith('/'):
        path = f'/{path}'

    frontend = _strip_scheme(getattr(settings, 'FRONTEND_BASE_DOMAIN', '') or '')

    if not frontend and request is not None:
        host = request.get_host().split(':')[0]
        if 'localhost' in host or host.startswith('127.'):
            frontend = 'localhost:5173'
        elif 'ethioexitexamprep.xyz' in host:
            frontend = 'ethioexitexamprep.xyz'
        else:
            frontend = host

    if not frontend:
        frontend = 'localhost:5173'

    host_only = frontend.split('/')[0]

    if 'localhost' in host_only or host_only.startswith('127.'):
        port = host_only.split(':', 1)[1] if ':' in host_only else '5173'
        return f'http://{slug}.localhost:{port}{path}'

    if host_only == 'ethioexitexamprep.xyz' or host_only.endswith('.ethioexitexamprep.xyz'):
        # Always use apex + tenant slug (ignore www)
        return f'https://{slug}.ethioexitexamprep.xyz{path}'

    if 'amazonaws.com' in host_only:
        scheme = 'https' if (request is not None and getattr(request, 'is_secure', lambda: False)()) else 'http'
        return f'{scheme}://{host_only}{path}?tenant={slug}'

    return f'https://{slug}.{host_only}{path}'


def _frontend_return_url(university):
    """Where the user lands after paying on Chapa."""
    slug = getattr(university, 'slug', None) or 'app'
    return build_tenant_portal_url(slug, path='/admin/vouchers/?status=success')


def initialize_chapa_payment(university, amount, credits, email):
    """
    Initialize a Chapa checkout session.
    Returns (response_dict, tx_ref) or ({status: failed, ...}, None).
    """
    if not university:
        return {'status': 'failed', 'message': 'University context required for payment'}, None

    if amount is None or float(amount) <= 0:
        return {'status': 'failed', 'message': 'Invalid payment amount'}, None

    tx_ref = f'TX-{university.slug.upper()}-{uuid.uuid4().hex[:12].upper()}'
    clean_key = _clean_secret()
    if not clean_key:
        return {'status': 'failed', 'message': 'CHAPA_SECRET_KEY is not configured'}, None

    callback = f'{_base_api_url()}/api/payments/webhook/'
    return_url = _frontend_return_url(university)

    # Chapa expects amount as string for some versions
    payload = {
        'amount': str(int(amount) if float(amount) == int(float(amount)) else amount),
        'currency': 'ETB',
        'email': email or f'billing@{university.slug}.edu',
        'first_name': (university.name or 'University')[:40],
        'last_name': 'Admin',
        'tx_ref': tx_ref,
        'callback_url': callback,
        'return_url': return_url,
        'customization': {
            'title': 'ExitExam Seats',
            'description': f'{credits} seat credits for {university.name}',
        },
        'meta': {
            'university_id': university.id,
            'credits': credits,
        },
    }

    headers = {
        'Authorization': f'Bearer {clean_key}',
        'Content-Type': 'application/json',
    }

    try:
        response = requests.post(CHAPA_URL, json=payload, headers=headers, timeout=30)
        try:
            data = response.json()
        except Exception:
            data = {
                'status': 'failed',
                'message': f'Invalid response from Chapa (HTTP {response.status_code})',
            }
        if response.status_code >= 400 and data.get('status') != 'success':
            data.setdefault('status', 'failed')
            data.setdefault('message', data.get('message') or f'Chapa HTTP {response.status_code}')
        return data, tx_ref
    except requests.RequestException as e:
        return {'status': 'failed', 'message': str(e)}, None


def verify_chapa_payment(tx_ref: str) -> dict:
    """
    Confirm transaction status with Chapa (server-side).
    Returns dict with at least {status, data?} where status is success|failed|...
    """
    clean_key = _clean_secret()
    if not clean_key or not tx_ref:
        return {'status': 'failed', 'message': 'Missing key or tx_ref'}

    url = f'{CHAPA_VERIFY_URL}/{tx_ref}'
    headers = {'Authorization': f'Bearer {clean_key}'}
    try:
        response = requests.get(url, headers=headers, timeout=30)
        return response.json()
    except requests.RequestException as e:
        return {'status': 'failed', 'message': str(e)}
