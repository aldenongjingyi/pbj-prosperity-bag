import re
from random import choices

from django.db import transaction
from django.utils import timezone
from django.utils.crypto import salted_hmac

from ..models import Voucher, VoucherDraw


def phone_key(value):
    """Match local and +60 mobile formats without persisting the number."""
    if not isinstance(value, str):
        return None
    digits = re.sub(r"[\s()-]", "", value)
    match = re.fullmatch(r"(?:\+?60|0)?(1[0-9]{8,9})", digits)
    if not match:
        return None
    return salted_hmac("fortune.phone", "60" + match[1], algorithm="sha256").hexdigest()


class AlreadyEntered(Exception):
    pass


@transaction.atomic
def reserve(kiosk, shopper, kind, attempt):
    campaign = kiosk.campaign
    inventory = list(Voucher.objects.select_for_update().filter(
        campaign=campaign, kind=kind, stock__gt=0
    ))
    existing = VoucherDraw.objects.filter(campaign=campaign, shopper=shopper).first()
    if existing:
        # Only an exact retry of a lost response may see the original result.
        if existing.reference == attempt and existing.kiosk_id == kiosk.pk:
            return existing
        raise AlreadyEntered
    if not inventory:
        return None

    voucher = choices(inventory, weights=[entry.stock for entry in inventory])[0]
    record = VoucherDraw.objects.create(
        campaign=campaign, kiosk=kiosk, shopper=shopper, reference=attempt,
        voucher=voucher, awarded_amount=voucher.amount,
    )
    voucher.stock -= 1
    voucher.save(update_fields=["stock"])
    return record


def collect(record, member):
    return VoucherDraw.objects.filter(pk=record.pk, collected_at__isnull=True).update(
        collected_at=timezone.now(), collected_by=member
    ) == 1
