"""Seed demo maintenance tickets and audit log entries (idempotent)."""
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from apps.accounts.admin_audit import AuditLog
from apps.maintenance.models import MaintenanceTicket
from apps.stations.models import Station, StationStatus

User = get_user_model()

TICKETS = [
    ("Connector #2 not delivering full power", "hardware", "open", None, "high", 450.00),
    ("Screen flickering on pay terminal", "software", "assigned", 3, "medium", 120.00),
    ("Cable insulation damaged", "hardware", "in_progress", 7, "critical", 890.00),
    ("Wi-Fi module replacement", "connectivity", "resolved", 12, "low", 85.50),
    ("Firmware update required", "software", "resolved", 20, "medium", 0.00),
]

AUDIT_SEEDS = [
    ("station.approve", "station", "Approved station after document review"),
    ("payout.complete", "payout", "Bank transfer released to owner"),
    ("dispute.resolve", "dispute", "Refund issued to customer wallet"),
    ("user.role_change", "user", "Role updated from customer to station_owner"),
    ("application.reject", "application", "Rejected: incomplete business documents"),
]


class Command(BaseCommand):
    help = "Seed demo maintenance tickets and audit logs."

    def handle(self, *args, **options):
        admin = User.objects.filter(email="mo@g.com").first()
        if not admin:
            raise CommandError("Admin user mo@g.com not found")

        stations = list(Station.objects.exclude(status=StationStatus.PENDING_REVIEW)[:12])
        if not stations:
            raise CommandError("No stations available")

        now = timezone.now()
        created_tickets = 0
        for i, (title, issue_type, status, assigned_off, priority, cost) in enumerate(TICKETS):
            st = stations[(i * 5) % len(stations)]
            connector = st.connectors.first()
            if not connector:
                continue
            _, was_created = MaintenanceTicket.objects.get_or_create(
                station=st,
                title=title,
                defaults=dict(
                    connector=connector,
                    reported_by=admin,
                    assigned_to=(admin if assigned_off is not None else None),
                    description="[demo] seeded maintenance ticket",
                    issue_type=issue_type,
                    status=status,
                    priority=priority,
                    estimated_cost=cost,
                ),
            )
            if was_created:
                created_tickets += 1

        created_logs = 0
        for i, (action, target_type, details_text) in enumerate(AUDIT_SEEDS):
            _, was_created = AuditLog.objects.get_or_create(
                actor=admin,
                action=action,
                target_type=target_type,
                target_id=str(100 + i),
                defaults=dict(details={"demo": True, "note": details_text}, ip_address="127.0.0.1"),
            )
            if was_created:
                created_logs += 1
                AuditLog.objects.filter(pk=1000000 + i * 0).none()

        self.stdout.write(self.style.SUCCESS(
            f"Seeded: {created_tickets} maintenance tickets, {created_logs} audit logs."
        ))
