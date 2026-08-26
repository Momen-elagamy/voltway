"""Seed rich demo data for a customer account across all pages.

Creates (idempotently, keyed on deterministic identifiers):
- 3 vehicles (plates prefixed DEM-)
- 9 bookings across statuses (notes tagged [demo N])
- 5 charging sessions (4 completed + 1 in progress) tied to demo vehicles
- 5 payments (4 completed + 1 refunded, transaction ids TXN-DEMO-*)
- 6 notifications (mixed read/unread)
- 4 station reviews (two with owner responses)
- 2 support disputes (one under review, one resolved)

Run: python manage.py seed_demo_customer --email momenelagamy12@gmail.com
"""
import random
from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from apps.bookings.models import Booking
from apps.charging.models import ChargingSession
from apps.disputes.models import Dispute
from apps.notifications.models import Notification
from apps.payments.models import Payment
from apps.reviews.models import Review
from apps.stations.models import Station
from apps.vehicles.models import Vehicle

User = get_user_model()

VEHICLES = [
    dict(make="Tesla", model_name="Model 3 Long Range", year=2023,
         battery_capacity=Decimal("60.0"), license_plate="DEM-1001",
         connector_type="ccs"),
    dict(make="Hyundai", model_name="Ioniq 5", year=2024,
         battery_capacity=Decimal("72.6"), license_plate="DEM-1002",
         connector_type="ccs"),
    dict(make="Nissan", model_name="Leaf", year=2022,
         battery_capacity=Decimal("39.0"), license_plate="DEM-1003",
         connector_type="type2"),
]

REVIEW_SEEDS = [
    ("Fast chargers, clean spot", 5,
     "Arrived at 10% and left at 80% in under half an hour. The cafe next door makes waiting easy."),
    ("Great location, busy evenings", 4,
     "Charging worked flawlessly but the bay was occupied when I first arrived. Better signage would help."),
    ("Solid experience overall", 4,
     "Plug and charge worked first try. Prices are fair compared to nearby options."),
    ("Okay but needs shade", 3,
     "Charger did its job, yet there is no shade over the bays which hurts in summer afternoons."),
]

OWNER_REPLIES = {
    "Fast chargers, clean spot": "Thank you! We are glad the location served you well.",
    "Okay but needs shade": "Thanks for the feedback — shading work is scheduled next quarter.",
}


class Command(BaseCommand):
    help = "Seed connected demo data (vehicles, bookings, sessions, payments, notifications, reviews, disputes)."

    def add_arguments(self, parser):
        parser.add_argument("--email", default="momenelagamy12@gmail.com")

    def handle(self, *args, **options):
        user = User.objects.filter(email=options["email"]).first()
        if not user:
            raise CommandError(f"User {options['email']} not found")

        stations = list(
            Station.objects.filter(status="active").order_by("id")
        )
        if len(stations) < 30:
            raise CommandError("Not enough active stations to seed against.")

        now = timezone.now()
        rnd = random.Random(42)
        vehicles = []
        for spec in VEHICLES:
            v, _ = Vehicle.objects.get_or_create(
                license_plate=spec["license_plate"],
                defaults={**spec, "owner": user},
            )
            vehicles.append(v)

        def station_at(i):
            return stations[(i * 11) % len(stations)]

        def connector_for(station):
            cs = list(station.connectors.all())
            avail = [c for c in cs if c.status == "available"]
            return rnd.choice(avail) if avail else cs[0]

        plan = [
            # (offset_days, hours, status, energy_kwh)
            (-26, 11, "completed", 34.2),
            (-19, 17, "completed", 21.8),
            (-13, 9, "completed", 47.5),
            (-6, 20, "completed", 18.4),
            (0, None, "active", None),
            (2, 15, "confirmed", None),
            (5, 12, "confirmed", None),
            (8, 10, "pending", None),
            (-9, 14, "cancelled", None),
        ]

        bookings = []
        for i, (day_off, hour, status, _energy) in enumerate(plan):
            st = station_at(i)
            conn = connector_for(st)
            start = now + timedelta(days=day_off)
            if hour is not None:
                start = start.replace(hour=hour, minute=0, second=0, microsecond=0)
            end = None
            cost = Decimal("0.00")
            energy = Decimal("0.00")
            if status == "completed":
                end = start + timedelta(minutes=rnd.randint(45, 95))
                energy = Decimal(str(plan[i][3]))
                cost = (energy * conn.price_per_kwh).quantize(Decimal("0.01"))
            bk, _ = Booking.objects.get_or_create(
                driver=user,
                station=st,
                connector=conn,
                start_time=start,
                defaults=dict(
                    connector=conn,
                    vehicle=vehicles[i % len(vehicles)],
                    end_time=end,
                    status=status,
                    energy_delivered_kwh=energy,
                    total_cost=cost,
                    notes=f"[demo {i}] seeded booking",
                ),
            )
            bookings.append(bk)

        completed_bookings = [b for b, p in zip(bookings, plan) if p[2] == "completed"]
        sessions = []
        for i, bk in enumerate(completed_bookings):
            sess, _ = ChargingSession.objects.get_or_create(
                booking=bk,
                defaults=dict(
                    station=bk.station,
                    connector=bk.connector,
                    driver=user,
                    vehicle=bk.vehicle,
                    status="completed",
                    start_time=bk.start_time,
                    end_time=bk.end_time,
                    energy_delivered_kwh=bk.energy_delivered_kwh,
                    total_cost=bk.total_cost,
                    session_fee=Decimal("0.00"),
                    idle_fee=Decimal("0.00"),
                ),
            )
            sessions.append(sess)

        active_bk = bookings[4]
        active_conn = active_bk.connector
        live_sess, _ = ChargingSession.objects.get_or_create(
            booking=active_bk,
            defaults=dict(
                station=active_bk.station,
                connector=active_conn,
                driver=user,
                vehicle=active_bk.vehicle,
                status="in_progress",
                start_time=now - timedelta(minutes=35),
                energy_delivered_kwh=Decimal("12.40"),
                total_cost=(Decimal("12.40") * active_conn.price_per_kwh).quantize(Decimal("0.01")),
            ),
        )

        methods = ["credit_card", "wallet", "debit_card", "credit_card", "credit_card"]
        payments = []
        pay_specs = [(s, "completed") for s in sessions[:3]] + [
            (sessions[3], "refunded"),
        ]
        for i, (sess, status) in enumerate(pay_specs):
            amount = sess.total_cost
            fee = (amount * Decimal("0.05")).quantize(Decimal("0.01"))
            pay, _ = Payment.objects.get_or_create(
                user=user,
                transaction_id=f"TXN-DEMO-{1000 + i}",
                defaults=dict(
                    booking=sess.booking,
                    charging_session=sess,
                    amount=amount,
                    platform_fee=fee,
                    owner_payout=amount - fee,
                    status=status,
                    method=methods[i % len(methods)],
                ),
            )
            payments.append(pay)

        notif_seeds = [
            ("booking_confirmed", "Booking confirmed", "Your charger reservation is confirmed.", False, 0),
            ("charging_started", "Charging started", "Your session is now charging at full speed.", False, -1),
            ("charging_completed", "Charging complete", "Session finished. Unplug when ready.", True, -2),
            ("payment_successful", "Payment successful", "Your payment was processed successfully.", True, -3),
            ("dispute_resolved", "Case resolved", "Your support case was resolved with a refund.", False, -5),
            ("general", "Welcome to VoltWay", "Explore stations around you and book your first charge.", True, -20),
        ]
        for ntype, title, msg, is_read, day_off in notif_seeds:
            n, created = Notification.objects.get_or_create(
                recipient=user,
                title=title,
                defaults=dict(
                    notification_type=ntype,
                    message=msg,
                    is_read=is_read,
                ),
            )
            if created:
                Notification.objects.filter(pk=n.pk).update(
                    created_at=now + timedelta(days=day_off)
                )

        for idx, (title, rating, comment) in enumerate(REVIEW_SEEDS):
            st = station_at(idx * 3 + 2)
            review, _ = Review.objects.update_or_create(
                driver=user,
                station=st,
                charging_session=None,
                defaults=dict(rating=rating, title=title, comment=comment),
            )
            reply = OWNER_REPLIES.get(title)
            if reply:
                Review.objects.filter(pk=review.pk).update(
                    owner_response=reply,
                    owner_responded_at=now - timedelta(days=1),
                )

        d1, _ = Dispute.objects.get_or_create(
            user=user,
            subject="[Demo] Slow charging speed at bay 2",
            defaults=dict(
                dispute_type="charging",
                status="under_review",
                description="The charger delivered far less power than advertised during my last session.",
                charging_session=sessions[1],
                booking=sessions[1].booking,
            ),
        )
        d2, _ = Dispute.objects.get_or_create(
            user=user,
            subject="[Demo] Double charge on my card",
            defaults=dict(
                dispute_type="payment",
                status="resolved",
                description="I was billed twice for the same charging session.",
                payment=payments[3],
                resolution="Refund issued to the original payment method.",
                refund_amount=payments[3].amount,
            ),
        )

        self.stdout.write(self.style.SUCCESS(
            f"Demo data ready for {user.email}: "
            f"{len(vehicles)} vehicles, {len(bookings)} bookings, "
            f"{len(sessions)} completed + 1 live session, {len(payments)} payments, "
            f"6 notifications, {len(REVIEW_SEEDS)} reviews, 2 disputes."
        ))
