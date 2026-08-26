"""Seed demo pricing rules for the demo station owner (idempotent)."""
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError

from apps.pricing.models import PricingRule
from apps.stations.models import Station, StationStatus

User = get_user_model()

RULES = [
    # (name_suffix, pricing_type, price, idle, session_fee, priority)
    ("Standard", "base", "0.4500", "0.2000", "5.00", 0),
    ("Peak Hours", "peak", "0.6800", "0.3500", "5.00", 10),
    ("Weekend Rate", "weekend", "0.5200", "0.2500", "4.00", 5),
    ("Off-Peak Nights", "off_peak", "0.3500", "0.1000", "3.00", 5),
    ("Holiday Rate", "holiday", "0.7500", "0.4000", "6.00", 8),
]


class Command(BaseCommand):
    help = "Seed demo pricing rules for the demo owner's active stations."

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
            for suffix, ptype, price, idle, fee, priority in RULES:
                _, was_created = PricingRule.objects.get_or_create(
                    station=st,
                    name=f"{suffix}",
                    pricing_type=ptype,
                    defaults=dict(
                        price_per_kwh=Decimal(price),
                        idle_fee_per_minute=Decimal(idle),
                        session_fee=Decimal(fee),
                        priority=priority,
                        is_active=True,
                    ),
                )
                if was_created:
                    created += 1

        self.stdout.write(self.style.SUCCESS(
            f"Pricing rules seeded: {created} created across {stations.count()} active stations."
        ))
