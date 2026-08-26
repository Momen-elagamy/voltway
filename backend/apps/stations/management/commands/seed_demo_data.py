"""Seed a complete, realistic Egyptian demo dataset for VoltWay.

Everything is FICTIONAL demo data (people, businesses, plates).
Financial records are created through the existing services layer
(payments/refunds/wallet/pricing) so every invariant holds:
    wallet ledger reconciles, fees come from the pricing engine,
    bookings obey their state machine, notifications flow normally.

Usage:
    python manage.py seed_demo_data                 # seed (idempotent)
    python manage.py seed_demo_data --flush-demo    # wipe demo data, then exit
"""

import random
from datetime import time, timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from apps.accounts.models import (
    ApplicationStatus,
    AuditLog,
    OwnerApplication,
)
from apps.bookings.models import Booking, BookingStatus
from apps.bookings.services import cancel_booking, confirm_booking, mark_no_show
from apps.charging.models import ChargingSession, SessionStatus
from apps.disputes.models import Dispute, DisputeMessage, DisputeStatus
from apps.maintenance.models import MaintenanceEvent, MaintenanceTicket, TicketStatus
from apps.notifications.models import (
    Notification,
    NotificationPreference,
    NotificationTemplate,
)
from apps.notifications.services import send_notification
from apps.payments.models import Payment, PaymentStatus
from apps.payments.services import complete_payment, create_payment, fail_payment, refund_payment
from apps.pricing.models import DayOfWeek, OperatingHours, PricingRule, PricingType
from apps.pricing.services import resolve_price
from apps.reviews.models import Review
from apps.staff.models import StationStaff
from apps.stations.models import (
    Connector,
    ConnectorStatus,
    FavoriteStation,
    Station,
    StationStatus,
)
from apps.wallet.models import Wallet
from apps.wallet.services import debit as wallet_debit
from apps.wallet.services import top_up as wallet_top_up

from ._egypt_demo_data import (
    AC_SPECS,
    ARABIC_REVIEWS,
    DEMO_EMAIL_DOMAIN,
    DEMO_PASSWORD,
    DISPUTE_SUBJECTS,
    DRIVERS,
    DC_SPECS,
    FLEETS,
    MAINTENANCE_TITLES,
    NOTIF_DRIVER,
    OWNERS,
    REVIEW_TEXTS_BAD,
    REVIEW_TEXTS_GOOD,
    REVIEW_TEXTS_MID,
    STATIONS,
    VEHICLE_MODELS,
)

RNG = random.Random(20260826)
NOW = timezone.now()

DC_FEE = {"50": "10.00", "60": "10.00", "120": "12.00", "150": "15.00"}


def _email(handle, tag):
    return "{}.{}{}".format(handle.lower().strip().replace(" ", "."), tag, DEMO_EMAIL_DOMAIN)


def _backdate(obj, when):
    """Rewrite auto timestamps so history looks real (skips missing fields)."""
    fields = {}
    meta_fields = {f.name for f in type(obj)._meta.fields}
    if "created_at" in meta_fields:
        fields["created_at"] = when
    if "updated_at" in meta_fields:
        fields["updated_at"] = when
    if fields:
        type(obj).objects.filter(pk=obj.pk).update(**fields)
    obj.refresh_from_db()


class Command(BaseCommand):
    help = "Seed the Egyptian demo dataset (fictional, idempotent)."

    def add_arguments(self, parser):
        parser.add_argument("--flush-demo", action="store_true",
                            help="Delete all previously seeded demo data and exit.")

    def handle(self, *args, **options):
        self.User = get_user_model()
        if options["flush_demo"]:
            self._flush()
            return

        if self.User.objects.filter(email__endswith=DEMO_EMAIL_DOMAIN).exists():
            self.stdout.write(self.style.WARNING(
                "Demo data already present. Use --flush-demo to recreate."
            ))
            self._print_summary()
            return

        self.busy = {}
        self.counts = {}

        with transaction.atomic():
            self._seed_admin()
            owners = self._seed_owners()
            drivers = self._seed_drivers()
            staff_users = self._seed_staff_users(owners)
            stations = self._seed_stations(owners)
            self._seed_pricing(stations)
            vehicles_by_driver = self._seed_vehicles(drivers)
            self._seed_history(drivers, stations, vehicles_by_driver)
            self._seed_wallet_activity(drivers)
            self._seed_live_activity(drivers, stations, vehicles_by_driver)
            self._seed_recent_week(drivers, stations)
            self._seed_connector_statuses(stations)
            self._seed_favorites(drivers, stations)
            self._seed_reviews(drivers, stations)
            self._seed_disputes(drivers)
            self._seed_maintenance(stations, staff_users)
            self._seed_staff_assignments(stations, staff_users)
            self._seed_fleets(drivers)
            self._seed_templates_and_prefs(drivers)
            self._seed_extra_notifications(drivers, owners)
            self._seed_audit_polish()

        try:
            call_command("seed_media_images", verbosity=0)
        except Exception as exc:  # offline is fine; UI has branded fallbacks
            self.stdout.write(f"(station photos skipped: {exc.__class__.__name__})")

        self.stdout.write(self.style.SUCCESS("\nDemo data seeded successfully."))
        self._print_summary()

    # ------------------------------------------------------------- flushing --
    def _flush(self):
        users = self.User.objects.filter(email__endswith=DEMO_EMAIL_DOMAIN)
        count = users.count()
        users.delete()  # cascades wallets/bookings/sessions/payments/reviews/etc.
        NotificationTemplate.objects.filter(key__in=[
            "booking_confirmed", "charging_completed",
            "maintenance_created", "payout_completed",
        ]).delete()
        self.stdout.write(self.style.SUCCESS(
            f"Flushed {count} demo users and all cascaded demo data."))

    # ---------------------------------------------------------------- users --
    def _mk_user(self, email, first, last, role):
        user, created = self.User.objects.get_or_create(
            email=email, defaults=dict(first_name=first, last_name=last, role=role),
        )
        if created:
            user.set_password(DEMO_PASSWORD)
            user.email_verified = True
            user.phone_number = "+201{}{:08d}".format(RNG.randint(0, 9), RNG.randint(10000000, 99999999))
            user.save()
        return user

    def _seed_admin(self):
        self.admin = self._mk_user(_email("ops admin", "x"), "Hazem", "El Sherbiny", "admin")
        self.admin.is_staff = True
        self.admin.is_superuser = True
        self.admin.save(update_fields=["is_staff", "is_superuser"])
        self.counts["admins"] = 1

    def _seed_owners(self):
        owners = []
        for i, o in enumerate(OWNERS):
            u = self._mk_user(_email(o["handle"], "own"), o["first"], o["last"], "station_owner")
            app, created = OwnerApplication.objects.get_or_create(
                user=u,
                defaults=dict(
                    business_name=o["business"], business_type=o["type"],
                    business_phone="+2010{}234567".format(i),
                    business_address=o["address"], business_city=o["city"],
                    business_registration_number=o["reg"],
                    status=ApplicationStatus.APPROVED,
                    reviewed_at=NOW - timedelta(days=80),
                ),
            )
            if created:
                _backdate(app, NOW - timedelta(days=82))
            owners.append(u)
        self.counts["owners"] = len(owners)
        return owners

    def _seed_drivers(self):
        drivers = [
            self._mk_user(_email("{} {}".format(f, l).strip(), "drv"), f.strip(), l.strip(), "customer")
            for f, l in DRIVERS
        ]
        self.counts["drivers"] = len(drivers)
        return drivers

    def _seed_staff_users(self, owners):
        staff = []
        roles = [("Station Manager", "Manager"), ("Maintenance Technician", "Tech"), ("Operations Agent", "Ops")]
        for o_idx, owner in enumerate(owners[:5]):
            for j, (label, tag) in enumerate(roles[: RNG.choice([2, 3])]):
                u = self._mk_user(
                    _email("{} staff{}".format(owner.first_name, j), "s{}{}".format(o_idx, j)),
                    owner.first_name, "Ghanem" if j % 2 else "Sharif", "customer",
                )
                staff.append((u, label, owner))
        self.counts["staff_users"] = len(staff)
        return staff

    # ------------------------------------------------------------ stations --
    def _seed_stations(self, owners):
        stations = []
        for idx, (name, address, city, lat, lng, own_i) in enumerate(STATIONS):

            def jitter(v, d=0.008):
                return round(v + RNG.uniform(-d, d), 6)

            station, _ = Station.objects.get_or_create(
                name=name,
                defaults=dict(
                    owner=owners[own_i],
                    description=RNG.choice([
                        "Fast DC and reliable AC charging in the heart of {}. Cafes and shops nearby.".format(city),
                        "24/7 accessible charging hub serving {} commuters and ride-hailing fleets.".format(city),
                        "Covered bays with CCS fast chargers -- ideal for quick top-ups around {}.".format(city),
                        "Gateway charging point connecting {} to the national EV corridor.".format(city),
                    ]),
                    address="{}, {}, Egypt".format(address, city),
                    city=city,
                    latitude=str(jitter(lat)),
                    longitude=str(jitter(lng)),
                    status=StationStatus.ACTIVE,
                    opening_time=time(0, 0) if idx % 3 == 0 else time(7, 0),
                    closing_time=time(23, 59) if idx % 3 == 0 else time(23, 0),
                ),
            )
            stations.append(station)
            self._make_connectors(station)
        self.counts["stations"] = len(stations)
        return stations

    def _make_connectors(self, station):
        n_dc = RNG.choice([1, 2]) if RNG.random() < 0.6 else RNG.choice([2, 3])
        n_ac = RNG.choice([0, 1, 2])
        chosen = [dict(zip(("ctype", "kw", "price", "fee", "idle"), dc))
                  for dc in RNG.sample(DC_SPECS, min(n_dc, len(DC_SPECS)))]
        chosen += [dict(zip(("ctype", "kw", "price", "fee", "idle"), ac))
                   for ac in RNG.sample(AC_SPECS, min(n_ac, len(AC_SPECS)))]
        for spec in chosen:
            Connector.objects.get_or_create(
                station=station,
                connector_type=spec["ctype"],
                power_kw=Decimal(spec["kw"]),
                defaults=dict(price_per_kwh=Decimal(spec["price"])),
            )

    # -------------------------------------------------------------- pricing --
    def _seed_pricing(self, stations):
        rules = hours_rows = 0
        for st in stations:
            dcs = st.connectors.filter(power_kw__gte=50)
            acs = st.connectors.filter(power_kw__lt=50)
            if dcs.exists():
                ref = dcs.first()
                PricingRule.objects.get_or_create(
                    station=st, name="DC Fast Base", pricing_type=PricingType.BASE,
                    defaults=dict(price_per_kwh=ref.price_per_kwh,
                                  session_fee=Decimal(DC_FEE.get(str(int(ref.power_kw)), "10.00")),
                                  idle_fee_per_minute=Decimal("0.50"), priority=10),
                )
                rules += 1
                if RNG.random() < 0.5:
                    PricingRule.objects.get_or_create(
                        station=st, name="DC Peak Evening", pricing_type=PricingType.PEAK,
                        defaults=dict(price_per_kwh=(ref.price_per_kwh * Decimal("1.15")).quantize(Decimal("0.0001")),
                                      priority=20),
                    )
                    rules += 1
            if acs.exists():
                ref = acs.first()
                PricingRule.objects.get_or_create(
                    station=st, name="AC Standard", pricing_type=PricingType.BASE,
                    defaults=dict(price_per_kwh=ref.price_per_kwh, priority=5),
                )
                rules += 1
            for day_value, _label in DayOfWeek.choices:
                _, created = OperatingHours.objects.get_or_create(
                    station=st, day_of_week=day_value,
                    defaults=dict(open_time=time(7, 0), close_time=time(23, 0),
                                  peak_start=time(18, 0) if day_value in ("monday", "tuesday", "wednesday") else None,
                                  peak_end=time(22, 0) if day_value in ("monday", "tuesday", "wednesday") else None),
                )
                hours_rows += 1 if created else 0
        self.counts["pricing_rules"] = rules
        self.counts["operating_hours"] = hours_rows

    # ------------------------------------------------------------- vehicles --
    def _seed_vehicles(self, drivers):
        out = {}
        used = set()
        for drv in drivers:
            out[drv.id] = []
            from apps.vehicles.models import Vehicle

            for _ in range(RNG.choice([0, 1, 1, 2])):
                make, model, _trim, battery, ctype = RNG.choice(VEHICLE_MODELS)
                plate = self._plate(used)
                veh = Vehicle.objects.create(
                    owner=drv, make=make, model_name=model,
                    year=RNG.randint(2021, 2026), battery_capacity=Decimal(battery),
                    license_plate=plate, connector_type=ctype,
                )
                out[drv.id].append(veh)
        self.counts["vehicles"] = sum(len(v) for v in out.values())
        return out

    @staticmethod
    def _plate(used):
        while True:
            plate = "{} {}".format(RNG.choice(["ZH", "BN", "SG", "TR", "KM", "LA"]), RNG.randint(1000, 9999))
            if plate not in used:
                used.add(plate)
                return plate

    # -------------------------------------------------------------- history --
    def _fits(self, conn_id, start, end):
        return all(end <= s or start >= e for s, e in self.busy.get(conn_id, []))

    def _reserve(self, conn_id, start, end):
        self.busy.setdefault(conn_id, []).append((start, end))

    def _pick_pair(self, stations, start, duration_min):
        end = start + timedelta(minutes=duration_min)
        candidates = list(stations)
        RNG.shuffle(candidates)
        for st in candidates[:12]:
            for conn in st.connectors.all():
                if conn.status == ConnectorStatus.AVAILABLE and self._fits(conn.id, start, end):
                    return st, conn
        return None

    def _seed_history(self, drivers, stations, vehicles_by_driver):
        target_sessions = 165
        made_sessions = made_bookings = made_payments = failed_sessions = 0
        methods_pool = ["credit_card"] * 5 + ["debit_card"] * 2 + ["wallet"] * 2

        attempts = 0
        while made_sessions < target_sessions and attempts < target_sessions * 6:
            attempts += 1
            driver = RNG.choice(drivers)
            start = self._weighted_past()
            power_hint = RNG.choice([50, 60, 120, 150, 22])
            duration = RNG.randint(25, 55) if power_hint >= 50 else RNG.randint(60, 170)
            pair = self._pick_pair(stations, start, duration)
            if pair is None:
                continue
            st, conn = pair
            end = start + timedelta(minutes=duration)

            energy = (Decimal(power_hint) * Decimal(duration) / Decimal(60)
                      * Decimal(str(round(RNG.uniform(0.45, 0.85), 2)))).quantize(Decimal("0.1"))
            energy = min(max(energy, Decimal("4.0")), Decimal("85.0"))

            price = resolve_price(station_id=st.id, energy_kwh=energy,
                                  duration_minutes=duration, when=end)
            total = Decimal(price["total"])

            vehicle = (RNG.choice(vehicles_by_driver[driver.id])
                       if vehicles_by_driver[driver.id] and RNG.random() < 0.7 else None)

            booking = Booking.objects.create(
                station=st, connector=conn, driver=driver, vehicle=vehicle,
                start_time=start - timedelta(minutes=RNG.randint(2, 10)),
                end_time=end, status=BookingStatus.COMPLETED,
                energy_delivered_kwh=energy, total_cost=total,
            )
            self._reserve(conn.id, start, end)
            made_bookings += 1

            session = ChargingSession.objects.create(
                booking=booking, station=st, connector=conn, driver=driver,
                vehicle=vehicle, status=SessionStatus.COMPLETED,
                start_time=start, end_time=end, energy_delivered_kwh=energy,
                total_cost=total,
                session_fee=Decimal(price["session_fee"]),
                idle_fee=Decimal(price["idle_fee"]),
            )

            method = RNG.choice(methods_pool)
            payment = create_payment(user=driver, amount=total, payment_method=method,
                                     charging_session=session, booking=booking)
            if method == "wallet":
                try:
                    wallet_debit(driver, total, payment=payment,
                                 description="Charging at {}".format(st.name))
                except ValueError:
                    method = "credit_card"
                    payment.method = "credit_card"
                    payment.save(update_fields=["method"])
            complete_payment(payment.id)
            made_sessions += 1
            made_payments += 1

            ts = start - timedelta(days=RNG.randint(1, 3))
            _backdate(booking, ts)
            _backdate(session, start)
            _backdate(payment, end)

        # FAILED short sessions (no payment)
        for _ in range(8):
            driver = RNG.choice(drivers)
            start = self._weighted_past(max_days_ago=40)
            pair = self._pick_pair(stations, start, 8)
            if pair is None:
                continue
            st, conn = pair
            sess = ChargingSession.objects.create(
                station=st, connector=conn, driver=driver,
                status=SessionStatus.FAILED, start_time=start,
                end_time=start + timedelta(minutes=RNG.randint(2, 7)),
            )
            self._reserve(conn.id, start, start + timedelta(minutes=10))
            _backdate(sess, start)
            failed_sessions += 1

        # cancellations & no-shows through the real state machine
        for _ in range(14):
            driver = RNG.choice(drivers)
            start = self._weighted_past()
            pair = self._pick_pair(stations, start, 90)
            if pair is None:
                continue
            st, conn = pair
            b = Booking.objects.create(station=st, connector=conn, driver=driver,
                                       start_time=start, status=BookingStatus.PENDING)
            _backdate(b, start - timedelta(days=1))
            if RNG.random() < 0.75:
                cancel_booking(b, cancelled_by="system")
            else:
                confirm_booking(b)
                if RNG.random() < 0.4:
                    mark_no_show(b)
            self._reserve(conn.id, start, start + timedelta(minutes=120))
            made_bookings += 1

        # standalone failed card payments (recent spike realism)
        for _ in range(6):
            driver = RNG.choice(drivers)
            p = create_payment(user=driver, amount=Decimal(RNG.randint(15, 90)),
                               payment_method="credit_card")
            fail_payment(p.id, reason="Issuer declined")
            _backdate(p, NOW - timedelta(days=RNG.randint(0, 6), hours=RNG.randint(0, 20)))
            made_payments += 1

        # Guarantee "today" looks alive: several completed sessions + one
        # failure inside the last 24h so admin 24h metrics are never zero.
        for _ in range(9):
            driver = RNG.choice(drivers)
            start = NOW - timedelta(minutes=RNG.randint(45, 1400))
            power_hint = RNG.choice([50, 120, 150])
            duration = RNG.randint(22, 48)
            pair = self._pick_pair(stations, start, duration)
            if pair is None:
                continue
            st, conn = pair
            end = start + timedelta(minutes=duration)
            energy = (Decimal(power_hint) * Decimal(duration) / Decimal(60)
                      * Decimal(str(round(RNG.uniform(0.5, 0.85), 2)))).quantize(Decimal("0.1"))
            price = resolve_price(station_id=st.id, energy_kwh=energy,
                                  duration_minutes=duration, when=end)
            total = Decimal(price["total"])
            booking = Booking.objects.create(
                station=st, connector=conn, driver=driver,
                start_time=start - timedelta(minutes=RNG.randint(2, 8)),
                end_time=end, status=BookingStatus.COMPLETED,
                energy_delivered_kwh=energy, total_cost=total,
            )
            session = ChargingSession.objects.create(
                booking=booking, station=st, connector=conn, driver=driver,
                status=SessionStatus.COMPLETED, start_time=start, end_time=end,
                energy_delivered_kwh=energy, total_cost=total,
                session_fee=Decimal(price["session_fee"]),
                idle_fee=Decimal(price["idle_fee"]),
            )
            self._reserve(conn.id, start, end)
            payment = create_payment(user=driver, amount=total,
                                     payment_method=RNG.choice(["credit_card", "wallet"]),
                                     charging_session=session, booking=booking)
            if payment.method == "wallet":
                try:
                    wallet_debit(driver, total, payment=payment,
                                 description="Charging at {}".format(st.name))
                except ValueError:
                    payment.method = "credit_card"
                    payment.save(update_fields=["method"])
            complete_payment(payment.id)
            made_sessions += 1
            made_bookings += 1
            made_payments += 1

        driver = RNG.choice(drivers)
        f_start = NOW - timedelta(hours=RNG.randint(2, 10))
        fpair = self._pick_pair(stations, f_start, 6)
        if fpair:
            fst, fconn = fpair
            fsess = ChargingSession.objects.create(
                station=fst, connector=fconn, driver=driver,
                status=SessionStatus.FAILED, start_time=f_start,
                end_time=f_start + timedelta(minutes=RNG.randint(2, 5)),
            )
            self._reserve(fconn.id, f_start, f_start + timedelta(minutes=8))
            _backdate(fsess, f_start)
            failed_sessions += 1

        self.counts.update(bookings=made_bookings, sessions=made_sessions,
                           failed_sessions=failed_sessions, payments=made_payments)

    def _weighted_past(self, min_days_ago=1, max_days_ago=75):
        r = RNG.random() ** 0.55  # bias toward recent weeks (growth trend)
        days = max_days_ago - int((max_days_ago - min_days_ago) * r)
        base = NOW - timedelta(days=max(days, min_days_ago))
        stamp = base + timedelta(hours=RNG.randint(8, 22), minutes=RNG.randint(0, 59))
        return stamp.replace(second=RNG.randint(0, 59), microsecond=0)

    # --------------------------------------------------------------- wallet --
    def _seed_wallet_activity(self, drivers):
        tops = 0
        low = 0
        for drv in drivers:
            if RNG.random() < 0.85:
                amount = str(RNG.choice([100, 150, 250, 400, 500, 750, 1000, 1500]))
                try:
                    tx = wallet_top_up(drv, amount,
                                       payment_method=RNG.choice(["credit_card", "debit_card"]),
                                       description="Wallet top-up")
                except ValueError:
                    continue
                when = NOW - timedelta(days=RNG.randint(3, 70), hours=RNG.randint(0, 20))
                _backdate(tx.payment, when)
                _backdate(tx, when)
                tops += 1
            Wallet.objects.filter(user=drv).update(currency="EGP")
            w = Wallet.objects.filter(user=drv).first()
            if w and w.balance < Decimal("150"):
                low += 1
        self.counts["wallet_topups"] = tops
        self.counts["low_balance_wallets"] = low

    # ----------------------------------------------------------------- live --
    def _seed_live_activity(self, drivers, stations, vehicles_by_driver):
        from apps.charging.services import start_session

        active = upcoming = 0
        for st in RNG.sample(stations, k=min(len(stations), 12)):
            if active >= 5:
                break
            conn = st.connectors.filter(status=ConnectorStatus.AVAILABLE).first()
            if not conn:
                continue
            driver = RNG.choice(drivers)
            try:
                start_session(driver=driver, station_id=st.id, connector_id=conn.id,
                              vehicle_id=(vehicles_by_driver[driver.id][0].id
                                          if vehicles_by_driver[driver.id] else None))
                active += 1
            except Exception:
                continue

        from apps.bookings.services import create_booking as svc_booking

        for i, driver in enumerate(RNG.sample(drivers, k=8)):
            st = stations[(i * 5) % len(stations)]
            conn = st.connectors.filter(status=ConnectorStatus.AVAILABLE).first()
            if not conn:
                continue
            start = (NOW + timedelta(days=1 + RNG.randint(0, 2))).replace(
                hour=RNG.randint(9, 20), minute=RNG.choice([0, 30]), second=0, microsecond=0)
            try:
                booking = svc_booking(driver=driver, station_id=st.id, connector_id=conn.id,
                                      vehicle_id=None, start_time=start, notes="Demo visit")
                if RNG.random() < 0.6:
                    confirm_booking(booking)
                upcoming += 1
            except Exception:
                continue
        self.counts["active_sessions_now"] = active
        self.counts["upcoming_bookings"] = upcoming

    def _seed_recent_week(self, drivers, stations):
        """Dense last-7-days activity so every owner's charts are alive."""
        from apps.charging.services import start_session

        made = payments_made = 0
        # Round-robin owners -> every owner gets recent revenue.
        by_owner = {}
        for st in stations:
            by_owner.setdefault(st.owner_id, []).append(st)
        for k in range(30):
            st_list = list(by_owner.values())[k % len(by_owner)]
            st = RNG.choice(st_list)
            conn = st.connectors.filter(status=ConnectorStatus.AVAILABLE).first()
            if not conn:
                continue
            driver = RNG.choice(drivers)
            start = NOW - timedelta(days=RNG.randint(0, 6),
                                    hours=RNG.randint(1, 20), minutes=RNG.randint(0, 59))
            power_hint = 120 if RNG.random() < 0.5 else (60 if RNG.random() < 0.6 else 22)
            duration = RNG.randint(22, 55) if power_hint >= 50 else RNG.randint(70, 150)
            end = start + timedelta(minutes=duration)
            if not self._fits(conn.id, start, end):
                continue
            energy = (Decimal(power_hint) * Decimal(duration) / Decimal(60)
                      * Decimal(str(round(RNG.uniform(0.5, 0.85), 2)))).quantize(Decimal("0.1"))
            price = resolve_price(station_id=st.id, energy_kwh=energy,
                                  duration_minutes=duration, when=end)
            total = Decimal(price["total"])
            booking = Booking.objects.create(
                station=st, connector=conn, driver=driver,
                start_time=start - timedelta(minutes=RNG.randint(2, 8)),
                end_time=end, status=BookingStatus.COMPLETED,
                energy_delivered_kwh=energy, total_cost=total,
            )
            session = ChargingSession.objects.create(
                booking=booking, station=st, connector=conn, driver=driver,
                status=SessionStatus.COMPLETED, start_time=start, end_time=end,
                energy_delivered_kwh=energy, total_cost=total,
                session_fee=Decimal(price["session_fee"]),
                idle_fee=Decimal(price["idle_fee"]),
            )
            self._reserve(conn.id, start, end)
            payment = create_payment(user=driver, amount=total,
                                     payment_method="credit_card",
                                     charging_session=session, booking=booking)
            complete_payment(payment.id)
            _backdate(session, start)
            _backdate(payment, end)
            made += 1
            payments_made += 1

        # More live sessions right now, spread across different owners.
        started = 0
        for st_list in list(by_owner.values()):
            if started >= 12:
                break
            st = RNG.choice(st_list)
            conn = st.connectors.filter(status=ConnectorStatus.AVAILABLE).first()
            driver = RNG.choice(drivers)
            if conn:
                try:
                    start_session(driver=driver, station_id=st.id,
                                  connector_id=conn.id, vehicle_id=None)
                    started += 1
                except Exception:
                    continue
        self.counts["recent_week_sessions"] = made
        self.counts["live_sessions"] = started

    def _seed_connector_statuses(self, stations):
        off = maint = 0
        for st in stations:
            for conn in st.connectors.all():
                if conn.status != ConnectorStatus.AVAILABLE:
                    continue  # occupied by the live sessions above
                roll = RNG.random()
                if roll < 0.06:
                    conn.status = ConnectorStatus.OFFLINE
                    conn.save(update_fields=["status", "updated_at"])
                    off += 1
                elif roll < 0.11:
                    conn.status = ConnectorStatus.MAINTENANCE
                    conn.save(update_fields=["status", "updated_at"])
                    maint += 1
        self.counts["offline_chargers"] = off
        self.counts["maintenance_chargers"] = maint

    # ------------------------------------------- favorites/reviews/disputes --
    def _seed_favorites(self, drivers, stations):
        favs = 0
        for drv in drivers:
            if RNG.random() > 0.55:
                continue
            for st in RNG.sample(stations, k=RNG.randint(1, 4)):
                _, created = FavoriteStation.objects.get_or_create(user=drv, station=st)
                favs += 1 if created else 0
        self.counts["favorites"] = favs

    def _seed_reviews(self, drivers, stations):
        made = responded = 0
        for drv in drivers:
            done = (ChargingSession.objects
                    .filter(driver=drv, status=SessionStatus.COMPLETED)
                    .select_related("station").order_by("?")[:2])
            for sess in done:
                roll = RNG.random()
                if roll < 0.62:
                    title, comment = RNG.choice(REVIEW_TEXTS_GOOD)
                    rating = RNG.choice([5, 5, 5, 4])
                elif roll < 0.88:
                    title, comment = RNG.choice(REVIEW_TEXTS_MID)
                    rating = RNG.choice([3, 4])
                else:
                    title, comment = RNG.choice(REVIEW_TEXTS_BAD)
                    rating = RNG.choice([1, 2])
                review, created = Review.objects.get_or_create(
                    station=sess.station, driver=drv,
                    defaults=dict(charging_session=sess, rating=rating,
                                  title=title, comment=comment),
                )
                if created:
                    _backdate(review, sess.end_time + timedelta(hours=RNG.randint(2, 48)))
                    made += 1
        for title, comment in ARABIC_REVIEWS:
            drv = RNG.choice(drivers)
            st = RNG.choice(stations)
            _, created = Review.objects.get_or_create(
                station=st, driver=drv, defaults=dict(rating=5, title=title, comment=comment),
            )
            made += 1 if created else 0
        for review in Review.objects.filter(owner_response="").order_by("?")[:40]:
            response = RNG.choice([
                "Thank you! See you on your next charge.",
                "We will look into the parking issue this week.",
                "Thanks for the feedback -- maintenance has been scheduled.",
                "شكرًا لتقييمك، سعداء بخدمتك دائمًا.",
            ])
            ts = review.created_at + timedelta(days=RNG.randint(1, 4))
            Review.objects.filter(pk=review.pk).update(
                owner_response=response, owner_responded_at=ts, updated_at=ts)
            responded += 1
        self.counts["reviews"] = made
        self.counts["review_responses"] = responded

    def _seed_disputes(self, drivers):
        msgs = 0
        statuses = [DisputeStatus.OPEN, DisputeStatus.UNDER_REVIEW, DisputeStatus.RESOLVED,
                    DisputeStatus.RESOLVED, DisputeStatus.REJECTED, DisputeStatus.CLOSED]
        descriptions = {
            "payment": "I believe I was billed incorrectly for my last charging session.",
            "charging": "The session stopped halfway through and restarted on its own.",
            "booking": "Another car was parked in my reserved bay when I arrived.",
            "station": "Could not access the station during opening hours.",
            "other": "The map showed available but the connector was offline.",
        }
        for i, (dtype, subject) in enumerate(DISPUTE_SUBJECTS):
            driver = drivers[(i * 3) % len(drivers)]
            payment = (Payment.objects.filter(user=driver, status=PaymentStatus.COMPLETED)
                       .select_related("charging_session").order_by("-created_at").first())
            status = statuses[i % len(statuses)]
            dispute = Dispute.objects.create(
                user=driver, dispute_type=dtype, status=status,
                subject=subject, description=descriptions[dtype],
                payment=payment if dtype == "payment" else None,
                charging_session=(getattr(payment, "charging_session", None)
                                  if dtype == "charging" else None),
            )
            _backdate(dispute, NOW - timedelta(days=RNG.randint(2, 25)))
            DisputeMessage.objects.create(dispute=dispute, sender=driver,
                                          body="Details from the app timeline attached.")
            msgs += 1
            if status in (DisputeStatus.UNDER_REVIEW, DisputeStatus.RESOLVED, DisputeStatus.CLOSED):
                DisputeMessage.objects.create(
                    dispute=dispute, sender=self.admin, is_staff=True,
                    body="Our team reviewed the session logs and payment records.")
                dispute.assigned_to = self.admin
                msgs += 1
            if status in (DisputeStatus.RESOLVED, DisputeStatus.CLOSED):
                refund_amt = Decimal("0.00")
                if payment and RNG.random() < 0.6:
                    refund_amt = payment.amount
                    refund_payment(payment.id, reason="Dispute #{}".format(dispute.pk),
                                   amount=refund_amt)
                    DisputeMessage.objects.create(
                        dispute=dispute, sender=self.admin, is_staff=True,
                        body="تم استرداد المبلغ إلى وسيلة الدفع الأصلية.")
                    msgs += 1
                    resolution = "Refund issued to the original payment method."
                else:
                    resolution = "Reviewed -- no billing error found; fee waived as goodwill."
                DisputeMessage.objects.create(
                    dispute=dispute, sender=self.admin, is_staff=True, body=resolution)
                dispute.resolution = resolution
                dispute.refund_amount = refund_amt
                dispute.status = (DisputeStatus.RESOLVED if status == DisputeStatus.RESOLVED
                                  else DisputeStatus.CLOSED)
                dispute.save(update_fields=["assigned_to", "resolution", "refund_amount",
                                            "status", "updated_at"])
                AuditLog.objects.create(actor=self.admin, action="dispute.resolve",
                                        target_type="dispute", target_id=str(dispute.pk))
            else:
                dispute.save(update_fields=["assigned_to"])
        self.counts["disputes"] = len(DISPUTE_SUBJECTS)
        self.counts["dispute_messages"] = msgs

    # ---------------------------------------------------------- maintenance --
    def _seed_maintenance(self, stations, staff_users):
        techs = [u for u, label, _o in staff_users if "Technician" in label] or [self.admin]
        made = events = 0
        for i in range(24):
            st = RNG.choice(stations)
            conn = st.connectors.first()
            if conn is None:
                continue
            title, issue_type, priority = MAINTENANCE_TITLES[i % len(MAINTENANCE_TITLES)]
            status = [TicketStatus.OPEN, TicketStatus.ASSIGNED, TicketStatus.IN_PROGRESS,
                      TicketStatus.RESOLVED][i % 4]
            ticket = MaintenanceTicket.objects.create(
                station=st, connector=conn, reported_by=st.owner,
                assigned_to=(RNG.choice(techs) if status != TicketStatus.OPEN else None),
                title=title, description="Reported via charger diagnostics panel.",
                issue_type=issue_type, status=status, priority=priority,
                estimated_cost=Decimal(RNG.choice([0, 250, 480, 850, 1200])),
                resolved_at=(NOW - timedelta(days=RNG.randint(0, 5))
                             if status == TicketStatus.RESOLVED else None),
            )
            _backdate(ticket, NOW - timedelta(days=RNG.randint(1, 30)))
            if status != TicketStatus.OPEN:
                MaintenanceEvent.objects.create(
                    ticket=ticket, technician=ticket.assigned_to,
                    action="Diagnosed on site",
                    notes=("Parts ordered" if status == TicketStatus.IN_PROGRESS else "Completed"),
                )
                events += 1
            made += 1
        self.counts["maintenance_tickets"] = made
        self.counts["maintenance_events"] = events

    # ----------------------------------------------------------------- staff --
    def _seed_staff_assignments(self, stations, staff_users):
        perms_view = ["view_station", "view_reports"]
        perms_ops = ["view_station", "manage_chargers", "manage_bookings", "view_revenue"]
        made = 0
        for u, label, owner in staff_users:
            owned = [s for s in stations if s.owner_id == owner.id]
            if not owned:
                continue
            StationStaff.objects.get_or_create(
                station=RNG.choice(owned), user=u,
                defaults=dict(role=label,
                              permissions=perms_ops if "Manager" in label else perms_view),
            )
            made += 1
        self.counts["staff_assignments"] = made

    # ---------------------------------------------------------------- fleets --
    def _seed_fleets(self, drivers):
        from apps.fleets.models import Fleet, FleetMember, FleetVehicle
        from apps.vehicles.models import Vehicle

        mgrs = [self._mk_user(_email(h, "flt"), f, l, "fleet_manager")
                for h, f, l in [("magued boulos", "Magued", "Boulos"),
                                ("nevine mattar", "Nevine", "Mattar")]]
        used = set()
        made_f = made_v = made_m = 0
        for spec in FLEETS:
            mgr = mgrs[spec["mgr"]]
            fleet, created = Fleet.objects.get_or_create(
                name=spec["name"], defaults=dict(owner=mgr, description=spec["desc"]),
            )
            made_f += 1 if created else 0
            for _ in range(RNG.randint(3, 7)):
                make, model, _trim, battery, ctype = RNG.choice(VEHICLE_MODELS)
                veh = Vehicle.objects.create(
                    owner=mgr, make=make, model_name=model,
                    year=RNG.randint(2022, 2026), battery_capacity=Decimal(battery),
                    license_plate=self._plate(used), connector_type=ctype,
                )
                FleetVehicle.objects.get_or_create(fleet=fleet, vehicle=veh)
                made_v += 1
            for member in RNG.sample(drivers, k=RNG.randint(1, 3)):
                _, c = FleetMember.objects.get_or_create(
                    fleet=fleet, user=member,
                    defaults=dict(role=RNG.choice(["operator", "viewer"])))
                made_m += 1 if c else 0
        self.counts.update(fleets=made_f, fleet_vehicles=made_v, fleet_members=made_m)

    # ------------------------------------------------ templates/prefs/notifs --
    def _seed_templates_and_prefs(self, drivers):
        TEMPLATES = [
            ("booking_confirmed", "Booking confirmed", "Your booking was confirmed. تم تأكيد الحجز بنجاح."),
            ("charging_completed", "Charging complete", "Session finished successfully. تم إكمال جلسة الشحن."),
            ("maintenance_created", "New maintenance request", "A new maintenance ticket was created for your station."),
            ("payout_completed", "Payout sent", "Your payout transfer was released to your bank account."),
        ]
        for key, title, message in TEMPLATES:
            NotificationTemplate.objects.get_or_create(
                key=key, defaults=dict(title=title, message=message,
                                       is_active=True, updated_by=self.admin),
            )
        muted_pool = ["general", "payout_requested", "review_received"]
        for drv in RNG.sample(drivers, k=max(1, len(drivers) // 3)):
            NotificationPreference.objects.get_or_create(
                user=drv, defaults=dict(muted_types=RNG.sample(muted_pool, k=RNG.randint(1, 2))),
            )

    def _seed_extra_notifications(self, drivers, owners):
        made = 0
        for drv in drivers:
            for ntype, title, message in RNG.sample(NOTIF_DRIVER, k=RNG.randint(1, 3)):
                n = send_notification(drv, ntype, title, message)
                if n:
                    _backdate(n, NOW - timedelta(days=RNG.randint(0, 20), hours=RNG.randint(0, 23)))
                    made += 1
        for owner in owners:
            for ntype, title, message in [
                ("general", "New booking received", "A driver booked a slot at one of your stations."),
                ("maintenance_created", "Maintenance ticket opened", "A technician was notified about a charger issue."),
                ("payout_completed", "Payout on the way", "Your weekly payout has been processed."),
            ]:
                n = send_notification(owner, ntype, title, message)
                if n:
                    _backdate(n, NOW - timedelta(days=RNG.randint(0, 14), hours=RNG.randint(0, 23)))
                    made += 1
        for ntype, title, message in [
            ("general", "Critical charger fault", "VoltWay Suez Desert Gate CCS-2 reported repeated faults."),
            ("payment_failed", "Failed payment spike", "Card declines increased in the last hour (Delta region)."),
            ("dispute_opened", "New dispute opened", "A driver disputed a charging session charge."),
            ("general", "Network health warning", "Offline charger ratio above 8% in the Alexandria cluster."),
            ("general", "Reconciliation note", "Owner payout batch ready for review."),
        ]:
            n = send_notification(self.admin, ntype, title, message)
            if n:
                _backdate(n, NOW - timedelta(days=RNG.randint(0, 5), hours=RNG.randint(0, 23)))
                made += 1
        self.counts["extra_notifications"] = made

    def _seed_audit_polish(self):
        seeds = [
            ("station.approve", "station", "Approved station after document review"),
            ("payout.complete", "payout", "Bank transfer released to owner"),
            ("user.role_change", "user", "Role updated from customer to station_owner"),
            ("application.approve", "application", "Approved EV operator application"),
        ]
        for i, (action, ttype, note) in enumerate(seeds):
            AuditLog.objects.get_or_create(
                actor=self.admin, action=action, target_type=ttype, target_id=str(900 + i),
                defaults=dict(details={"demo": True, "note": note}, ip_address="127.0.0.1"),
            )

    # -------------------------------------------------------------- summary --
    def _print_summary(self):
        U = self.User if hasattr(self, "User") else get_user_model()
        demo = lambda qs: qs.filter(email__endswith=DEMO_EMAIL_DOMAIN).count()  # noqa: E731
        own_st = Station.objects.filter(owner__email__endswith=DEMO_EMAIL_DOMAIN)
        rows = [
            "",
            "Users:               {}".format(demo(U.objects.all())),
            "Owners:              {}".format(demo(U.objects.filter(role="station_owner"))),
            "Stations:            {}".format(own_st.count()),
            "Chargers:            {}".format(Connector.objects.filter(station__in=own_st).count()),
            "Vehicles:            {}".format(self.counts.get("vehicles", "-")),
            "Bookings:            {}".format(Booking.objects.filter(driver__email__endswith=DEMO_EMAIL_DOMAIN).count()),
            "Sessions:            {}".format(ChargingSession.objects.filter(driver__email__endswith=DEMO_EMAIL_DOMAIN).count()),
            "Payments:            {}".format(Payment.objects.filter(user__email__endswith=DEMO_EMAIL_DOMAIN).count()),
            "Reviews:             {}".format(Review.objects.filter(driver__email__endswith=DEMO_EMAIL_DOMAIN).count()),
            "Favorites:           {}".format(FavoriteStation.objects.filter(user__email__endswith=DEMO_EMAIL_DOMAIN).count()),
            "Disputes:            {}".format(Dispute.objects.filter(user__email__endswith=DEMO_EMAIL_DOMAIN).count()),
            "Maintenance tickets: {}".format(MaintenanceTicket.objects.filter(station__in=own_st).count()),
            "",
            "All demo accounts use password: " + DEMO_PASSWORD,
            "Driver example:  ahmed.hassan.drv" + DEMO_EMAIL_DOMAIN,
            "Owner example:   tarek.elsayed.own" + DEMO_EMAIL_DOMAIN,
            "Admin:           ops.admin.x" + DEMO_EMAIL_DOMAIN,
        ]
        self.stdout.write("\n".join(rows))
