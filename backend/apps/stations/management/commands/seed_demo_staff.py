"""Seed demo staff assignments for the demo station owner (idempotent)."""
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError

from apps.staff.models import StationStaff
from apps.stations.models import Station, StationStatus

User = get_user_model()

STAFF_SEEDS = [
    # (email, first, last, role)
    ("sara.ops@voltway.test", "Sara", "Mahmoud", "Operator"),
    ("ahmed.tech@voltway.test", "Ahmed", "Hassan", "Technician"),
    ("lina.mgr@voltway.test", "Lina", "Adel", "Manager"),
]


class Command(BaseCommand):
    help = "Seed demo staff members assigned to demo owner stations."

    def add_arguments(self, parser):
        parser.add_argument("--email", default="momenelagamy1@gmail.com")

    def handle(self, *args, **options):
        owner = User.objects.filter(email=options["email"]).first()
        if not owner:
            raise CommandError(f"Owner {options['email']} not found")

        stations = list(Station.objects.filter(owner=owner, status=StationStatus.ACTIVE)[:3])
        if not stations:
            raise CommandError("Owner has no active stations to assign staff to.")

        created_staff = 0
        created_users = 0
        for i, (email, first, last, role) in enumerate(STAFF_SEEDS):
            user, user_created = User.objects.get_or_create(
                email=email,
                defaults=dict(
                    first_name=first,
                    last_name=last,
                    role="customer",
                    is_active=True,
                ),
            )
            if user_created:
                user.set_unusable_password()
                user.save(update_fields=["password"])
                created_users += 1

            station = stations[i % len(stations)]
            _, was_created = StationStaff.objects.get_or_create(
                station=station,
                user=user,
                defaults=dict(role=role),
            )
            if was_created:
                created_staff += 1

        self.stdout.write(self.style.SUCCESS(
            f"Staff seeded for {owner.email}: {created_staff} assignments "
            f"({created_users} new staff users created)."
        ))
