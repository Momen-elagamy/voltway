"""Seed the database with verified real Egyptian EV charging locations.

Data source: apps/stations/management/commands/data/egypt_ev_stations.json
compiled from Open Charge Map (CC BY 4.0) and the official Electra Egypt
public stations API. See SEED_DATA_SOURCES.md at the app root for the full
per-station source table and verification notes.

The command is idempotent: re-running it never creates duplicate stations.
Connector statuses, availability and prices are DEMO application state,
not claims about the live world.
"""
import json
from decimal import Decimal
from pathlib import Path

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.stations.models import Connector, ConnectorStatus, Station, StationStatus

DATA_FILE = Path(__file__).resolve().parent / "data" / "egypt_ev_stations.json"

DEMO_PRICE_TIERS = [
    (100, "9.5000"),   # high-power DC
    (50, "7.2500"),    # fast DC / mid power
    (None, "4.7500"),  # AC destination charging
]
LEVEL_DEFAULT_KW = {"type2": Decimal("22"), "ccs": Decimal("60"), "chademo": Decimal("50")}


def demo_price(kw):
    value = float(kw or 0)
    for floor, price in DEMO_PRICE_TIERS:
        if floor is None or value >= floor:
            return Decimal(price)
    return Decimal(DEMO_PRICE_TIERS[-1][1])


def haversine_m(a_lat, a_lng, b_lat, b_lng):
    from math import asin, cos, radians, sin, sqrt

    la1, lo1, la2, lo2 = map(radians, (float(a_lat), float(a_lng), float(b_lat), float(b_lng)))
    h = sin((la2 - la1) / 2) ** 2 + cos(la1) * cos(la2) * sin((lo2 - lo1) / 2) ** 2
    return 2 * 6371000.0 * asin(sqrt(h))


class Command(BaseCommand):
    help = "Seed verified real Egyptian EV charging stations (idempotent)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--owner-email",
            default="momenelagamy1@gmail.com",
            help="Existing station_owner account that owns the seeded stations.",
        )
        parser.add_argument("--dry-run", action="store_true",
                            help="Report what would be inserted without writing.")

    @transaction.atomic
    def handle(self, *args, **options):
        data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
        stations = data["stations"]

        user_model = get_user_model()
        owner_filter = user_model.objects.filter(email__iexact=options["owner_email"])
        if not owner_filter.exists():
            raise CommandError(
                f"No user found with email '{options['owner_email']}'. "
                "Create a station_owner account first or pass --owner-email."
            )
        owner = owner_filter.first()

        existing = list(Station.objects.values("id", "name", "latitude", "longitude"))
        sid = options["verbosity"]

        added, skipped_existing, skipped_dup_in_file = 0, [], []
        created_connector_count = 0
        seen_in_file = []

        for index, entry in enumerate(stations):
            name = entry["name"]
            lat, lng = Decimal(str(entry["latitude"])), Decimal(str(entry["longitude"]))

            near = next((e for e in existing + seen_in_file
                         if self._same_place(e, name, lat, lng)), None)
            if near is not None:
                if "id" in near:
                    skipped_existing.append(name)
                else:
                    skipped_dup_in_file.append(name)
                continue

            record = {"name": name, "latitude": lat, "longitude": lng,
                      "_station_id": None}
            seen_in_file.append(record)

            if options["dry_run"]:
                self.stdout.write(f"[dry-run] would create: {name} ({entry['city']})")
                added += 1
                continue

            operator = entry.get("operator") or ""
            description_bits = []
            if operator:
                description_bits.append(f"Operated by {operator}.")
            description_bits.append(entry.get("address", ""))
            station = Station.objects.create(
                owner=owner,
                name=name,
                description=" ".join(description_bits).strip(),
                address=entry.get("address") or f"{entry['city']}, Egypt",
                city=entry["city"],
                latitude=lat,
                longitude=lng,
                status=entry.get("status", StationStatus.PENDING_REVIEW),
                opening_time=None,
                closing_time=None,
            )
            if entry.get("opening_hours_24"):
                from datetime import time
                station.opening_time = time(0, 0)
                station.closing_time = time(23, 59)
                station.save(update_fields=["opening_time", "closing_time"])

            conn_idx = 0
            for spec in entry.get("connectors", []):
                count = int(spec.get("count") or 1)
                kw = spec.get("kw")
                power = Decimal(str(kw)) if kw else LEVEL_DEFAULT_KW.get(spec["type"])
                if power is None:
                    continue  # unknown power and unknown level -> do not fabricate
                for _ in range(min(count, 6)):
                    roll = (index * 7 + conn_idx) % 10
                    if roll >= 9:
                        status = ConnectorStatus.OFFLINE
                    elif roll >= 7:
                        status = ConnectorStatus.OCCUPIED
                    else:
                        status = ConnectorStatus.AVAILABLE
                    Connector.objects.create(
                        station=station,
                        connector_type=spec["type"],
                        power_kw=power,
                        price_per_kwh=demo_price(power),
                        status=status,
                    )
                    created_connector_count += 1
                    conn_idx += 1

            record["_station_id"] = station.id
            added += 1

        if sid >= 1:
            self.stdout.write(self.style.SUCCESS(
                f"Stations added: {added} | "
                f"skipped (already present): {len(skipped_existing)} | "
                f"skipped (duplicates): {len(skipped_dup_in_file)} | "
                f"connectors created: {created_connector_count}"
            ))
            by_op = {}
            for s in stations:
                op = s.get("operator") or "Unattributed"
                by_op[op] = by_op.get(op, 0) + 1
            for op, count in sorted(by_op.items(), key=lambda kv: -kv[1]):
                self.stdout.write(f"  {op}: {count}")

    @staticmethod
    def _same_place(record, name, lat, lng):
        if record.get("name", "").strip().lower() != name.strip().lower():
            return False
        return haversine_m(lat, lng, record["latitude"], record["longitude"]) < 150
