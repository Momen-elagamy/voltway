import pytest
from decimal import Decimal
from django.contrib.auth import get_user_model

from apps.payments.models import Payment, PaymentStatus, TransactionRecord
from apps.payments.services import (
    calculate_fees, create_payment, complete_payment,
    fail_payment, refund_payment,
)

User = get_user_model()


@pytest.fixture
def user(db):
    return User.objects.create_user(
        email="payer@example.com", password="testpass123",
    )


class TestPaymentServices:
    def test_calculate_fees(self):
        amount = Decimal("100.00")
        fee, payout = calculate_fees(amount)
        assert fee == Decimal("10.00")
        assert payout == Decimal("90.00")

    def test_create_payment(self, user):
        payment = create_payment(
            user=user,
            amount=Decimal("50.00"),
            payment_method="credit_card",
        )
        assert payment.status == PaymentStatus.PENDING
        assert payment.amount == Decimal("50.00")
        assert payment.platform_fee == Decimal("5.00")
        assert payment.owner_payout == Decimal("45.00")
        assert TransactionRecord.objects.filter(payment=payment).exists()

    def test_complete_payment(self, user):
        payment = create_payment(user=user, amount=Decimal("25.00"), payment_method="wallet")
        completed = complete_payment(payment.id)
        assert completed.status == PaymentStatus.COMPLETED

    def test_fail_payment(self, user):
        payment = create_payment(user=user, amount=Decimal("25.00"), payment_method="wallet")
        failed = fail_payment(payment.id)
        assert failed.status == PaymentStatus.FAILED

    def test_refund_payment(self, user):
        payment = create_payment(user=user, amount=Decimal("25.00"), payment_method="wallet")
        complete_payment(payment.id)
        refunded = refund_payment(payment.id, reason="Customer request")
        assert refunded.status == PaymentStatus.REFUNDED
        assert TransactionRecord.objects.filter(
            payment=payment, type="refund"
        ).exists()

    def test_cannot_complete_already_completed(self, user):
        payment = create_payment(user=user, amount=Decimal("10.00"), payment_method="wallet")
        complete_payment(payment.id)
        result = complete_payment(payment.id)
        assert result.status == PaymentStatus.COMPLETED
