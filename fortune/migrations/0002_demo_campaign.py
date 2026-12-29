from django.db import migrations


def seed_demo(apps, schema_editor):
    Campaign = apps.get_model("fortune", "Campaign")
    Kiosk = apps.get_model("fortune", "Kiosk")
    Voucher = apps.get_model("fortune", "Voucher")
    campaign = Campaign.objects.create(mall="pavilion-bukit-jalil", code="cny-demo")
    Kiosk.objects.create(campaign=campaign, name="demo")
    Voucher.objects.bulk_create([
        Voucher(campaign=campaign, kind="coins", amount=10, stock=60),
        Voucher(campaign=campaign, kind="coins", amount=20, stock=20),
        Voucher(campaign=campaign, kind="ang-pao", amount=10, stock=60),
        Voucher(campaign=campaign, kind="ang-pao", amount=20, stock=20),
    ])


class Migration(migrations.Migration):
    dependencies = [("fortune", "0001_initial")]
    operations = [migrations.RunPython(seed_demo, migrations.RunPython.noop)]
