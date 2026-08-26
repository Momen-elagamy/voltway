"""Seed demo operating hours for the demo station owner (idempotent)."""
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError

from apps.pricing.models import OperatingHours
from apps.stations.models import Station, StationStatus

User = get_user_model()

DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]

SCHEDULE = {
    "monday": ("06:00", "23:00", False, "17:00", "22:00"),
    "tuesday": ("06:00", "23:00", False, "17:00", "22:00"),
    "wednesday": ("06:00", "23:00", False, "17:00", "22:00"),
    "thursday": ("06:00", "23:00", False, "17:00", "22:00"),
    "friday": ("06:00", "23:59", False, "17:00", "22:00"),
    "saturday": ("07:00", "23:59", False, None, None),
    "sunday": ("07:00", "22:00", False, None, None),
}


class Command(BaseCommand):
    help = "Seed weekly operating hours for the demo owner's active stations."

    def add_arguments(self, parser):
        parser.add_argument("--email", default="momenelagamy1@gmail.com")

    def handle(self, *args, **options):
        owner = User.objects.filter(email=options["email"]).first()
        if not owner:
            raise CommandError(f"Owner {options['email']} not found")

        stations = Station.objects.filter(owner=owner, status=StationStatus.ACTIVE)
        if not stations.exists():
            raise CommandError("Owner has no active stations.")

        created = 0
        for st in stations:
            for day in DAYS:
                open_t, close_t, is_closed, peak_s, peak_e = SCHEDULE[day]
                _, was_created = OperatingHours.objects.get_or_create(
                    station=st,
                    day_of_week=day,
                    defaults=dict(
                        open_time=open_t,
                        close_time=close_t,
                        is_closed=is_closed,
                        peak_start=peak_s,
                        peak_end=peak_e,
                    ),
                )
                if was_created:
                    created += 1

        self.stdout.write(self.style.SUCCESS(
            f"Operating hours seeded: {created} rows across {stations.count()} stations."
        ))
