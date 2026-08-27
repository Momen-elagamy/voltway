from decimal import Decimal

from django.db import transaction

from apps.payments.models import Payment, PaymentStatus, TransactionRecord


PLATFORM_FEE_PERCENT = Decimal("0.10")


def calculate_fees(amount):
    platform_fee = (amount * PLATFORM_FEE_PERCENT).quantize(Decimal("0.01"))
    owner_payout = amount - platform_fee
    return platform_fee, owner_payout


@transaction.atomic
def create_payment(user, amount, payment_method, booking=None, charging_session=None):
    platform_fee, owner_payout = calculate_fees(amount)

    payment = Payment.objects.create(
        user=user,
        booking=booking,
        charging_session=charging_session,
        amount=amount,
        platform_fee=platform_fee,
        owner_payout=owner_payout,
        status=PaymentStatus.PENDING,
        method=payment_method,
    )

    txn_type = "charging" if charging_session else "booking"
    TransactionRecord.objects.create(
        payment=payment,
        type=txn_type,
        amount=amount,
        description=f"{txn_type.title()} payment",
    )

    return payment


@transaction.atomic
def complete_payment(payment_id):
    payment = Payment.objects.select_for_update().get(id=payment_id)
    if payment.status != PaymentStatus.PENDING:
        return payment

    payment.status = PaymentStatus.COMPLETED
    payment.save(update_fields=["status", "updated_at"])

    try:
        from apps.notifications.tasks import send_notification_task
        send_notification_task.delay(
            payment.user_id,
            "payment_successful",
            "Payment successful",
            f"Your payment of ${payment.amount} has been processed successfully.",
        )
    except Exception:
        pass

    return payment


@transaction.atomic
def fail_payment(payment_id, reason=""):
    payment = Payment.objects.select_for_update().get(id=payment_id)
    if payment.status != PaymentStatus.PENDING:
        return payment

    payment.status = PaymentStatus.FAILED
    payment.save(update_fields=["status", "updated_at"])

    try:
        from apps.notifications.tasks import send_notification_task
        send_notification_task.delay(
            payment.user_id,
            "payment_failed",
            "Payment failed",
            f"Your payment of ${payment.amount} could not be processed. {reason}".strip(),
        )
    except Exception:
        pass

    return payment


@transaction.atomic
def refund_payment(payment_id, reason="", amount=None):
    from decimal import InvalidOperation

    payment = Payment.objects.select_for_update().get(id=payment_id)
    if payment.status != PaymentStatus.COMPLETED:
        return payment

    if amount is None:
        refund_amount = payment.amount
    else:
        try:
            refund_amount = Decimal(str(amount))
        except (InvalidOperation, TypeError, ValueError):
            raise ValueError("Refund amount is invalid.")
        if refund_amount <= 0 or refund_amount > payment.amount:
            raise ValueError(
                "Refund amount must be positive and cannot exceed the payment amount."
            )

    payment.status = PaymentStatus.REFUNDED
    payment.save(update_fields=["status", "updated_at"])

    TransactionRecord.objects.create(
        payment=payment,
        type="refund",
        amount=refund_amount,
        description=f"Refund: {reason}" if reason else "Refund",
    )

    return payment
