import json
from uuid import UUID

from django.contrib.admin.views.decorators import staff_member_required
from django.core.exceptions import PermissionDenied
from django.db import IntegrityError
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, render
from django.urls import reverse
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.debug import sensitive_post_parameters
from django.views.decorators.http import require_GET, require_POST, require_http_methods

from .models import Campaign, Kiosk, Voucher, VoucherDraw
from .services import draw


@require_GET
@ensure_csrf_cookie
@never_cache
def game_page(request):
    kiosk = get_object_or_404(
        Kiosk.objects.select_related("campaign"),
        campaign__mall=request.GET.get("mall", "pavilion-bukit-jalil"),
        campaign__code=request.GET.get("campaign", "cny-demo"),
        name=request.GET.get("kiosk", "demo"),
        campaign__enabled=True,
    )
    return render(request, "fortune/game.html", {
        "campaign": kiosk.campaign,
        "bootstrap": {
            "mall": kiosk.campaign.mall,
            "kiosk": kiosk.name,
            "campaign": kiosk.campaign.code,
            "draw": reverse("fortune-draw"),
        },
    })


@require_POST
@never_cache
def api_draw(request):
    try:
        payload = json.loads(request.body)
        if not isinstance(payload, dict):
            raise ValueError
        attempt = UUID(str(payload.get("attempt")))
    except ValueError:
        return JsonResponse({"error": "Please start a new draw."}, status=400)
    shopper = draw.phone_key(payload.get("phone"))
    if not shopper:
        return JsonResponse({"error": "Enter a valid Malaysian mobile number."}, status=400)
    kind = payload.get("kind")
    if kind not in Voucher.Kind.values:
        return JsonResponse({"error": "Choose Coins or Ang Pao."}, status=400)
    kiosk = Kiosk.objects.select_related("campaign").filter(
        campaign__mall=payload.get("mall"), campaign__code=payload.get("campaign"),
        name=payload.get("kiosk"),
    ).first()
    if not kiosk or not kiosk.campaign.is_open:
        return JsonResponse({"error": "The draw is closed."}, status=403)
    try:
        record = draw.reserve(kiosk, shopper, kind, attempt)
    except (draw.AlreadyEntered, IntegrityError):
        return JsonResponse({"error": "This entry has already been used. Please see the event team."}, status=409)
    if record is None:
        return JsonResponse({"error": "This prize is out of stock. Try the other option."}, status=410)
    return JsonResponse({"amount": record.awarded_amount})


@never_cache
@staff_member_required
@sensitive_post_parameters("phone")
@require_http_methods(["GET", "POST"])
def staff_lookup(request):
    if not request.user.has_perm("fortune.view_voucherdraw"):
        raise PermissionDenied
    campaigns = Campaign.objects.order_by("-starts_on", "code")
    context = {"campaigns": campaigns}
    if request.method == "POST":
        campaign = get_object_or_404(Campaign, code=request.POST.get("campaign"))
        context["selected"] = campaign
        records = VoucherDraw.objects.select_related("voucher", "kiosk", "collected_by").filter(
            campaign=campaign
        )
        if "handover" in request.POST:
            if not request.user.has_perm("fortune.change_voucherdraw"):
                raise PermissionDenied
            record = get_object_or_404(records, reference=request.POST["handover"])
            context["confirmed"] = draw.collect(record, request.user)
            record.refresh_from_db()
            context["record"] = record
        else:
            shopper = draw.phone_key(request.POST.get("phone"))
            if shopper:
                context["record"] = records.filter(shopper=shopper).first()
                if not context["record"]:
                    context["error"] = "No draw found for that number in this campaign."
            else:
                context["error"] = "Enter a valid Malaysian mobile number."
    return render(request, "fortune/staff.html", context)
