import uuid
from datetime import date

from django.conf import settings
from django.db import models
from django.utils import timezone


class Campaign(models.Model):
    mall = models.SlugField()
    code = models.SlugField(unique=True)
    enabled = models.BooleanField(default=True)
    starts_on = models.DateField(default=date(2027, 1, 9))
    ends_on = models.DateField(default=date(2027, 2, 14))

    @property
    def is_open(self):
        preview = settings.DEBUG and self.code == "cny-demo"
        return self.enabled and (preview or self.starts_on <= timezone.localdate() <= self.ends_on)



class Kiosk(models.Model):
    campaign = models.ForeignKey(Campaign, on_delete=models.CASCADE)
    name = models.SlugField()

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["campaign", "name"], name="unique_campaign_kiosk")
        ]


class Voucher(models.Model):
    class Kind(models.TextChoices):
        COINS = "coins", "Coins"
        ANG_PAO = "ang-pao", "Ang Pao"

    campaign = models.ForeignKey(Campaign, on_delete=models.CASCADE)
    kind = models.CharField(max_length=10, choices=Kind.choices)
    amount = models.PositiveIntegerField()
    stock = models.PositiveIntegerField()


class VoucherDraw(models.Model):
    campaign = models.ForeignKey(Campaign, on_delete=models.PROTECT)
    kiosk = models.ForeignKey(Kiosk, on_delete=models.PROTECT)
    voucher = models.ForeignKey(Voucher, on_delete=models.PROTECT)
    shopper = models.CharField(max_length=64)
    drawn_at = models.DateTimeField(default=timezone.now)
    collected_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, null=True, blank=True,
    )
    reference = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    awarded_amount = models.PositiveIntegerField()
    collected_at = models.DateTimeField(null=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["campaign", "shopper"], name="one_draw_per_campaign")
        ]

    @property
    def serial(self):
        return f"PVJ{self.pk:09d}"
