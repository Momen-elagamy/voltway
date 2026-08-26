"""Redistribute seeded stations across multiple demo owner accounts."""
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from apps.staff.models import StationStaff
from apps.stations.models import Station

User = get_user_model()

MAIN_OWNER_EMAIL = "momenelagamy1@gmail.com"
KEPT_NAMES = {
    "Mobil Gas Station - AUC",
    "Stella di Mare",
    "Moria Mall",
    "Swan Lake: EV 14",
    "Möwenpick Hotel",
    "Galleria 40",
    "Sodic October Plaza",
    "Smart Village: CircleK",
    "KODE Sports Club",
    "Palm Hills Village Gardens Katameya VGK",
    "The Address East",
    "Raya HQ",
}

NEW_OWNERS = [
    ("watanya@voltway.test", "Watanya", "Energy"),
    ("infinity@voltway.test", "Infinity", "EV"),
    ("elsewedy@voltway.test", "Elsewedy", "Charge"),
    ("electra@voltway.test", "Electra", "Grid"),
]

SHARED_PASSWORD = "VoltDemo2026!"


class Command(BaseCommand):
    help = "Distribute seeded stations across five demo owner accounts."

    def handle(self, *args, **options):
        main_owner = User.objects.filter(email=MAIN_OWNER_EMAIL).first()
        if not main_owner:
            raise CommandError(f"{MAIN_OWNER_EMAIL} not found")

        owners = []
        for email, first, last in NEW_OWNERS:
            u, created = User.objects.get_or_create(
                email=email,
                defaults=dict(first_name=first, last_name=last,
                              role="station_owner", is_active=True),
            )
            if created:
                u.set_password(SHARED_PASSWORD)
                u.save(update_fields=["password"])
            elif not u.has_usable_password():
                u.set_password(SHARED_PASSWORD)
                u.save(update_fields=["password"])
            owners.append(u)

        kept, movable = [], []
        for st in Station.objects.filter(owner=main_owner).order_by("id"):
            (kept if st.name in KEPT_NAMES else movable).append(st)

        moved_counts = {u.email: 0 for u in owners}
        for i, st in enumerate(movable):
            st.owner = owners[i % len(owners)]
            st.save(update_fields=["owner", "updated_at"])
            moved_counts[st.owner.email] += 1

        # Drop orphaned demo staff assignments that now point at other owners' stations
        kept_ids = {s.id for s in kept}
        removed_staff, _ = StationStaff.objects.exclude(station_id__in=kept_ids).delete()

        self.stdout.write(self.style.SUCCESS(
            f"Kept {len(kept)} with {MAIN_OWNER_EMAIL}; "
            f"distributed {len(movable)}: "
            + ", ".join(f"{e.split('@')[0]}={n}" for e, n in moved_counts.items())
            + f" | removed {removed_staff} stale staff rows."
        ))
