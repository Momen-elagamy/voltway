from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.db import connection
from threading import Barrier

from apps.wallet.models import Wallet, WalletTransaction
from apps.wallet.services import credit_refund, debit, get_or_create_wallet, top_up

User = get_user_model()

pytestmark = pytest.mark.django_db


@pytest.fixture
def wallet_user(db):
    return User.objects.create_user(email="wallet@example.com", password="testpass123")


class TestWalletServices:
    def test_topup_increases_balance_and_ledgers(self, wallet_user):
        tx = top_up(wallet_user, "50.00")
        assert tx.balance_after == Decimal("50.00")
        assert WalletTransaction.objects.filter(
            wallet__user=wallet_user, type="topup"
        ).count() == 1
        # Top-up creates a completed simulated-gateway payment too.
        assert tx.payment is not None
        tx.payment.refresh_from_db()
        assert tx.payment.status == "completed"

    def test_topup_rejects_bad_amounts(self, wallet_user):
        with pytest.raises(ValueError):
            top_up(wallet_user, "-5")
        with pytest.raises(ValueError):
            top_up(wallet_user, "0")
        with pytest.raises(ValueError):
            top_up(wallet_user, "abc")
        with pytest.raises(ValueError):
            top_up(wallet_user, "1.999")  # 3 decimals

    def test_debit_insufficient_funds_atomic(self, wallet_user):
        top_up(wallet_user, "10.00")
        with pytest.raises(ValueError):
            debit(wallet_user, "25.00")
        wallet = get_or_create_wallet(wallet_user)
        wallet.refresh_from_db()
        assert wallet.balance == Decimal("10.00")
        assert WalletTransaction.objects.filter(type="payment").count() == 0

    def test_debit_success(self, wallet_user):
        top_up(wallet_user, "50.00")
        tx = debit(wallet_user, "20.00", description="session")
        assert tx.balance_after == Decimal("30.00")

    @pytest.mark.django_db(transaction=True)
    def test_concurrent_debits_do_not_overspend(self, wallet_user):
        """Two parallel debits of the same wallet must not both succeed."""
        top_up(wallet_user, "100.00")

        barrier = Barrier(2)
        results = []

        def worker():
            barrier.wait()
            try:
                debit(wallet_user, "80.00", description="race")
                results.append("ok")
            except ValueError:
                results.append("insufficient")

        threads = [Thread(worker) for _ in range(2)]
        for t in threads:
            t.start()
        for t in threads:
            t.join()

        assert sorted(results) == ["insufficient", "ok"]
        wallet = get_or_create_wallet(wallet_user)
        wallet.refresh_from_db()
        assert wallet.balance == Decimal("20.00")


class Thread:
    def __init__(self, fn):
        import threading

        self._t = threading.Thread(target=fn)

    def start(self):
        self._t.start()

    def join(self):
        self._t.join()


class TestWalletAPI:
    def list_wallet(self, client):
        return client.get("/api/v1/wallet/my/")

    def test_requires_auth(self, api_client):
        resp = api_client.get("/api/v1/wallet/my/")
        assert resp.status_code == 401

    def test_overview_and_topup_flow(self, auth_client):
        resp = auth_client.post(
            "/api/v1/wallet/my/topup/",
            {"amount": "75.50"},
            format="json",
        )
        assert resp.status_code == 201
        assert resp.data["wallet"]["balance"] == "75.50"

        overview = self.list_wallet(auth_client)
        assert overview.status_code == 200
        body = overview.json()
        assert body["wallet"]["balance"] == "75.50"
        assert len(body["transactions"]) == 1
        assert body["transactions"][0]["type"] == "topup"

    def test_topup_validation(self, auth_client):
        bad = auth_client.post("/api/v1/wallet/my/topup/", {"amount": "-3"}, format="json")
        assert bad.status_code == 400


class TestSessionStopPaymentIntegration:
    def _make_station_charging(self, owner, driver):
        from apps.stations.models import Connector, Station
        from apps.pricing.models import PricingRule

        station = Station.objects.create(
            owner=owner,
            name="Pay Station",
            address="1 Test Way",
            city="Testville",
            latitude="40.000000",
            longitude="-74.000000",
            status="active",
        )
        connector = Connector.objects.create(
            station=station,
            connector_type="CCS",
            power_kw=Decimal("150"),
            price_per_kwh=Decimal("0.3000"),
        )
        PricingRule.objects.create(
            station=station,
            name="base",
            price_per_kwh=Decimal("0.3000"),
            priority=0,
        )
        session = None
        from apps.charging.services import start_session

        session = start_session(driver=driver, station_id=station.id, connector_id=connector.id)
        return station, connector, session

    def test_stop_creates_completed_payment_card(self, api_client, user, station_owner):
        _, _, session = self._make_station_charging(station_owner, user)
        client = api_client
        login = client.post(
            "/api/v1/auth/login/",
            {"email": user.email, "password": "testpass123"},
            format="json",
        )
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")

        resp = client.post(
            f"/api/v1/charging/manage/{session.id}/stop/",
            {"energy_kwh": "10", "payment_method": "credit_card"},
            format="json",
        )
        assert resp.status_code == 200

        from apps.payments.models import Payment

        payment = Payment.objects.get(charging_session_id=session.id)
        assert payment.status == "completed"
        assert payment.amount > 0
        assert payment.platform_fee + payment.owner_payout == payment.amount

    def test_stop_with_wallet_debits_balance(self, api_client, user, station_owner):
        top_up(user, "100.00")
        _, _, session = self._make_station_charging(station_owner, user)
        client = api_client
        login = client.post(
            "/api/v1/auth/login/",
            {"email": user.email, "password": "testpass123"},
            format="json",
        )
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")

        resp = client.post(
            f"/api/v1/charging/manage/{session.id}/stop/",
            {"energy_kwh": "5", "payment_method": "wallet"},
            format="json",
        )
        assert resp.status_code == 200
        wallet = get_or_create_wallet(user)
        wallet.refresh_from_db()
        assert wallet.balance < Decimal("100.00")

        ledger = WalletTransaction.objects.filter(type="payment", wallet__user=user)
        assert ledger.exists()

    def test_stop_with_empty_wallet_fails_cleanly(self, api_client, user, station_owner):
        _, _, session = self._make_station_charging(station_owner, user)
        client = api_client
        login = client.post(
            "/api/v1/auth/login/",
            {"email": user.email, "password": "testpass123"},
            format="json",
        )
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")

        resp = client.post(
            f"/api/v1/charging/manage/{session.id}/stop/",
            {"energy_kwh": "5", "payment_method": "wallet"},
            format="json",
        )
        assert resp.status_code == 400
        assert "Insufficient" in resp.data["detail"]

        session.refresh_from_db()
        assert session.status == "in_progress"

    def test_invoice_endpoint(self, api_client, user, station_owner):
        _, _, session = self._make_station_charging(station_owner, user)
        client = api_client
        login = client.post(
            "/api/v1/auth/login/",
            {"email": user.email, "password": "testpass123"},
            format="json",
        )
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")
        client.post(
            f"/api/v1/charging/manage/{session.id}/stop/",
            {"energy_kwh": "8", "payment_method": "credit_card"},
            format="json",
        )

        from apps.payments.models import Payment

        payment = Payment.objects.get(charging_session_id=session.id)
        invoice = client.get(f"/api/v1/payments/my/{payment.id}/invoice/")
        assert invoice.status_code == 200
        data = invoice.json()
        assert data["invoice_number"].startswith("VW-")
        assert data["total"] == str(payment.amount)
        assert any("Energy" in line["description"] for line in data["lines"])
