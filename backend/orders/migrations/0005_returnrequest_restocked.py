from django.db import migrations, models


def mark_prior_receipts(apps, schema_editor):
    # Before this field, every received return unconditionally restored inventory.
    apps.get_model('orders', 'ReturnRequest').objects.filter(
        status__in=['received', 'refunded'],
    ).update(restocked=True)


class Migration(migrations.Migration):
    dependencies = [('orders', '0004_returnrequest')]
    operations = [
        migrations.AddField(model_name='returnrequest', name='restocked', field=models.BooleanField(default=False)),
        migrations.RunPython(mark_prior_receipts, migrations.RunPython.noop),
    ]
