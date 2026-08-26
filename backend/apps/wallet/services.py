from decimal import Decimal

import logging

from django.db import transaction

from apps.wallet.models import Wallet, WalletTransaction, WalletTransactionType

logger = logging.getLogger("voltway.wallet")


def get_or_create_wallet(user):
    wallet, _ = Wallet.objects.get_or_create(user=user)
    return wallet


@transaction.atomic
def top_up(user, amount, payment_method="credit_card", description=""):
    """Credit the wallet. Amount must be positive with <= 2 decimal places."""
    from apps.payments.services import create_payment, complete_payment

    amount = _clean_amount(amount)
    if amount is None or amount <= 0:
        raise ValueError("Top-up amount must be greater than zero.")
    if amount > Decimal("10000.00"):
        raise ValueError("Single top-ups cannot exceed $10000.00.")

    # Simulated gateway: charge the card first, then credit the wallet.
    payment = create_payment(
        user=user,
        amount=amount,
        payment_method=payment_method,
    )
    complete_payment(payment.id)

    wallet = get_or_create_wallet(user)
    wallet = Wallet.objects.select_for_update().get(pk=wallet.pk)
    wallet.balance += amount
    wallet.save(update_fields=["balance", "updated_at"])
    tx = WalletTransaction.objects.create(
        wallet=wallet,
        type=WalletTransactionType.TOPUP,
        amount=amount,
        balance_after=wallet.balance,
        description=description or "Wallet top-up",
        payment=payment,
    )
    logger.info("wallet.topup user=%s amount=%s balance=%s", user.pk, amount, wallet.balance)
    return tx


@transaction.atomic
def debit(user, amount, payment=None, description=""):
    """Atomically debit the wallet; raises ValueError on insufficient funds."""
    amount = _clean_amount(amount)
    if amount is None or amount <= 0:
        raise ValueError("Debit amount must be greater than zero.")

    # Missing wallets are created on demand so a zero balance surfaces as
    # an explicit insufficient-funds error instead of a confusing 404.
    get_or_create_wallet(user)
    wallet = Wallet.objects.select_for_update().get(user=user)

    if wallet.balance < amount:
        raise ValueError(
            "Insufficient wallet balance. Available: ${0}".format(wallet.balance)
        )

    wallet.balance -= amount
    wallet.save(update_fields=["balance", "updated_at"])
    tx = WalletTransaction.objects.create(
        wallet=wallet,
        type=WalletTransactionType.PAYMENT,
        amount=amount,
        balance_after=wallet.balance,
        description=description or "Charging session payment",
        payment=payment,
    )
    logger.info("wallet.debit user=%s amount=%s balance=%s", user.pk, amount, wallet.balance)
    return tx


@transaction.atomic
def credit_refund(user, amount, payment=None, description=""):
    amount = _clean_amount(amount)
    if amount is None or amount <= 0:
        raise ValueError("Refund amount must be greater than zero.")
    wallet = get_or_create_wallet(user)
    wallet = Wallet.objects.select_for_update().get(pk=wallet.pk)
    wallet.balance += amount
    wallet.save(update_fields=["balance", "updated_at"])
    return WalletTransaction.objects.create(
        wallet=wallet,
        type=WalletTransactionType.REFUND,
        amount=amount,
        balance_after=wallet.balance,
        description=description or "Refund",
        payment=payment,
    )


def _clean_amount(value):
    from decimal import InvalidOperation

    if isinstance(value, Decimal):
        amount = value
    else:
        try:
            amount = Decimal(str(value).strip())
        except (InvalidOperation, TypeError, ValueError):
            return None
    if amount != amount.quantize(Decimal("0.01")):
        return None
    return amount
