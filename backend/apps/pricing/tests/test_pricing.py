import pytest
from decimal import Decimal
from django.contrib.auth import get_user_model
from django.utils import timezone

from apps.pricing.models import PricingRule, PricingType, OperatingHours, DayOfWeek
from apps.pricing.services import resolve_price
from apps.stations.models import Station, StationStatus, Connector, ConnectorStatus

User = get_user_model()


@pytest.fixture
def owner(db):
    return User.objects.create_user(
        email="owner@example.com", password="testpass123",
        role="station_owner",
    )


@pytest.fixture
def station(owner):
    return Station.objects.create(
        owner=owner, name="Test Station", address="123 Main St",
        city="Austin", latitude=30.2672, longitude=-97.7431,
        status=StationStatus.ACTIVE,
    )


@pytest.fixture
def connector(station):
    return Connector.objects.create(
        station=station, connector_type="ccs", power_kw=150,
        price_per_kwh=Decimal("0.3000"), status=ConnectorStatus.AVAILABLE,
    )


@pytest.fixture
def base_rule(station):
    return PricingRule.objects.create(
        station=station, name="Base Rate",
        pricing_type=PricingType.BASE,
        price_per_kwh=Decimal("0.2500"),
        idle_fee_per_minute=Decimal("0.0500"),
        session_fee=Decimal("1.00"),
        is_active=True, priority=0,
    )


@pytest.fixture
def peak_rule(station):
    return PricingRule.objects.create(
        station=station, name="Peak Rate",
        pricing_type=PricingType.PEAK,
        price_per_kwh=Decimal("0.4000"),
        idle_fee_per_minute=Decimal("0.1000"),
        session_fee=Decimal("2.00"),
        is_active=True, priority=10,
    )


class TestPricingServices:
    def test_resolve_price_with_rule(self, station, connector, base_rule):
        result = resolve_price(
            station_id=station.id,
            energy_kwh=Decimal("30.00"),
            duration_minutes=0,
        )
        assert result["rule_name"] == "Base Rate"
        assert Decimal(result["energy_cost"]) == Decimal("7.50")
        assert Decimal(result["session_fee"]) == Decimal("1.00")
        assert Decimal(result["total"]) == Decimal("8.50")

    def test_resolve_price_fallback_to_connector(self, station, connector):
        result = resolve_price(
            station_id=station.id,
            energy_kwh=Decimal("10.00"),
        )
        assert result["rule_name"] == "Connector Default"
        assert Decimal(result["price_per_kwh"]) == Decimal("0.3000")

    def test_idle_fee_calculation(self, station, connector, base_rule):
        result = resolve_price(
            station_id=station.id,
            energy_kwh=Decimal("30.00"),
            duration_minutes=60,
        )
        billable = 60 - 15  # 15 min grace
        expected_idle = Decimal(str(billable)) * Decimal("0.0500")
        assert Decimal(result["idle_fee"]) == expected_idle.quantize(Decimal("0.01"))
