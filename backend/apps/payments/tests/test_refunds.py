import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.payments.models import Payment, PaymentStatus, TransactionRecord
from apps.payments.services import refund_payment

pytestmark = pytest.mark.django_db

User = get_user_model()


@pytest.fixture
def payer(db):
    return User.objects.create_user(email="payer@example.com", password="testpass123")


@pytest.fixture
def completed_payment(payer):
    return Payment.objects.create(
        user=payer, amount="100.00", status=PaymentStatus.COMPLETED
    )


class TestRefundRules:
    def test_full_refund_by_default(self, completed_payment):
        refund_payment(completed_payment.id)
        completed_payment.refresh_from_db()
        assert completed_payment.status == PaymentStatus.REFUNDED
        assert TransactionRecord.objects.filter(
            payment=completed_payment, type="refund", amount="100.00"
        ).exists()

    def test_partial_refund_allowed(self, completed_payment):
        refund_payment(completed_payment.id, amount="25.50")
        assert TransactionRecord.objects.filter(
            payment=completed_payment, type="refund", amount="25.50"
        ).exists()

    def test_over_refund_rejected(self, completed_payment):
        with pytest.raises(ValueError, match="cannot exceed"):
            refund_payment(completed_payment.id, amount="150.00")
        completed_payment.refresh_from_db()
        assert completed_payment.status == PaymentStatus.COMPLETED

    def test_negative_refund_rejected(self, completed_payment):
        with pytest.raises(ValueError, match="positive"):
            refund_payment(completed_payment.id, amount="-5")

    def test_double_refund_is_noop(self, completed_payment):
        refund_payment(completed_payment.id)
        refund_payment(completed_payment.id)  # second call returns unchanged
        records = TransactionRecord.objects.filter(payment=completed_payment, type="refund")
        assert records.count() == 1


class TestAdminRefundEndpoint:
    def test_admin_can_refund(self, admin_client, completed_payment):
        resp = admin_client.post(
            f"/api/v1/payments/admin/{completed_payment.id}/refund/",
            {"reason": "Customer request"},
            format="json",
        )
        assert resp.status_code == 200
        completed_payment.refresh_from_db()
        assert completed_payment.status == PaymentStatus.REFUNDED
