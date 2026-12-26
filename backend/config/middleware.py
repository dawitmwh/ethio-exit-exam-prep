from django.http import JsonResponse
from core.models import University
from core.thread_local import set_current_university, clear_current_university


class TenantMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response
        print("Tenant Middleware is running...")

    def __call__(self, request):
        # Get hostname without port
        host = request.get_host().split(":")[0].lower()
        path = request.path

        # ---------------------------------------------------------
        # YOUR ROOT / BASE HOSTS (marketing + owner portal)
        # ---------------------------------------------------------
        ROOT_HOSTS = {
            "localhost",
            "127.0.0.1",
            "ec2-51-20-150-131.eu-north-1.compute.amazonaws.com",
            "ethioexitexamprep.xyz",
            "www.ethioexitexamprep.xyz",
        }

        PRODUCTION_ROOT = "ethioexitexamprep.xyz"
        EC2_ROOT = "ec2-51-20-150-131.eu-north-1.compute.amazonaws.com"

        # ---------------------------------------------------------
        # WEBHOOKS / TUNNELS / STATIC
        # ---------------------------------------------------------
        is_webhook = "webhook" in path.lower()
        is_tunnel = any(x in host for x in ("amazonaws", "pinggy", "ngrok", "piggy"))
        # True root (single label) or explicit www / localhost style
        parts = host.split(".")
        is_explicit_root = (
            host in ROOT_HOSTS
            or len(parts) == 1
            or parts[0] in ("www", "localhost", "127")
        )

        if is_explicit_root or is_tunnel or is_webhook:
            request.tenant = None
            clear_current_university()
            return self.get_response(request)

        # ---------------------------------------------------------
        # LOCAL DEVELOPMENT
        # Example: universal-college.localhost
        # ---------------------------------------------------------
        if host.endswith(".localhost"):
            tenant_slug = host.split(".")[0]

        # ---------------------------------------------------------
        # AWS EC2 TENANT (test DNS)
        # Example: universal-college.ec2-51-20-150-131.eu-north-1.compute.amazonaws.com
        # ---------------------------------------------------------
        elif host.endswith(f".{EC2_ROOT}"):
            tenant_slug = host[: -(len(EC2_ROOT) + 1)].split(".")[0]

        # ---------------------------------------------------------
        # PRODUCTION DOMAIN TENANT
        # Example: aau.ethioexitexamprep.xyz  or  arsi.ethioexitexamprep.xyz
        # ---------------------------------------------------------
        elif host.endswith(f".{PRODUCTION_ROOT}"):
            # strip the production root; remaining left-most label is the slug
            # e.g. "aau.ethioexitexamprep.xyz" -> "aau"
            left = host[: -(len(PRODUCTION_ROOT) + 1)]
            tenant_slug = left.split(".")[0] if left else None
            if not tenant_slug or tenant_slug in ("www", "api", "admin"):
                request.tenant = None
                return self.get_response(request)

        # ---------------------------------------------------------
        # UNKNOWN HOST
        # ---------------------------------------------------------
        else:
            request.tenant = None
            return self.get_response(request)

        # ---------------------------------------------------------
        # FIND UNIVERSITY
        # ---------------------------------------------------------
        if not tenant_slug:
            request.tenant = None
            return self.get_response(request)

        tenant = University.objects.filter(
            slug=tenant_slug,
            is_active=True
        ).first()

        if tenant:
            request.tenant = tenant
            set_current_university(tenant)
        else:
            return JsonResponse(
                {
                    "error": "Portal not found",
                    "slug": tenant_slug,
                    "host": host,
                },
                status=404
            )

        try:
            response = self.get_response(request)
            return response
        finally:
            clear_current_university()
