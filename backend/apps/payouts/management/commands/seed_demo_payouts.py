"""Seed demo payout requests for station owners (idempotent)."""
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from apps.payouts.models import Payout

User = get_user_model()

PAYOUT_SEEDS = [
    # (days_ago, amount, status, method)
    (-2, 184.50, "requested", "bank_transfer"),
    (-5, 96.20, "requested", "instapay"),
    (-9, 240.00, "processing", "bank_transfer"),
    (-18, 312.75, "completed", "bank_transfer"),
    (-32, 158.40, "completed", "instapay"),
    (-14, 75.00, "failed", "bank_transfer"),
]


class Command(BaseCommand):
    help = "Seed demo payout requests for the demo station owner."

    def add_arguments(self, parser):
        parser.add_argument("--email", default="momenelagamy1@gmail.com")

    def handle(self, *args, **options):
        owner = User.objects.filter(email=options["email"]).first()
        if not owner:
            raise CommandError(f"Owner {options['email']} not found")

        now = timezone.now()
        created = 0
        for i, (day_off, amount, status, method) in enumerate(PAYOUT_SEEDS):
            ref = f"DEMO-PO-{1000 + i}"
            payout, was_created = Payout.objects.get_or_create(
                owner=owner,
                transaction_ref=ref,
                defaults=dict(
                    amount=amount,
                    status=status,
                    payment_method=method,
                    notes="[demo] seeded payout",
                ),
            )
            if was_created:
                created += 1
                if status in ("completed", "failed"):
                    Payout.objects.filter(pk=payout.pk).update(
                        processed_at=now - timedelta(days=abs(day_off) - 1),
                        created_at=now - timedelta(days=abs(day_off)),
                    )
                else:
                    Payout.objects.filter(pk=payout.pk).update(
                        created_at=now - timedelta(days=abs(day_off)),
                    )

        self.stdout.write(self.style.SUCCESS(
            f"Payouts ready for {owner.email}: {created} created "
            f"({Payout.objects.filter(owner=owner).count()} total)."
        ))
