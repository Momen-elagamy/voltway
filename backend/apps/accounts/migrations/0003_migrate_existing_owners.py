from django.db import migrations


def migrate_existing_owners(apps, schema_editor):
    User = apps.get_model("accounts", "User")
    OwnerApplication = apps.get_model("accounts", "OwnerApplication")
    from django.utils import timezone

    owners = User.objects.filter(role="station_owner")
    applications = []
    for owner in owners:
        if not OwnerApplication.objects.filter(user=owner).exists():
            applications.append(
                OwnerApplication(
                    user=owner,
                    business_name=owner.get_full_name() or owner.email,
                    business_type="individual",
                    business_phone=owner.phone_number or "",
                    business_address="",
                    business_city="",
                    status="approved",
                    reviewed_at=timezone.now(),
                )
            )
    OwnerApplication.objects.bulk_create(applications)


def reverse_migrate(apps, schema_editor):
    OwnerApplication = apps.get_model("accounts", "OwnerApplication")
    OwnerApplication.objects.filter(status="approved", business_type="individual").delete()


class Migration(migrations.Migration):

    dependencies = [
        ("accounts", "0002_add_owner_application"),
    ]

    operations = [
        migrations.RunPython(migrate_existing_owners, reverse_migrate),
    ]
