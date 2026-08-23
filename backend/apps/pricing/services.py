from decimal import Decimal

from django.db import models
from django.utils import timezone


def resolve_price(station_id, energy_kwh, duration_minutes=0, when=None):
    from apps.pricing.models import PricingRule, PricingType

    if when is None:
        when = timezone.now()

    active_rules = PricingRule.objects.filter(
        station_id=station_id,
        is_active=True,
    ).filter(
        models.Q(valid_from__isnull=True) | models.Q(valid_from__lte=when),
        models.Q(valid_to__isnull=True) | models.Q(valid_to__gte=when),
    ).order_by("-priority", "pricing_type")

    base_rule = active_rules.filter(pricing_type=PricingType.BASE).first()
    time_rule = _get_time_based_rule(active_rules, when)

    rule = time_rule or base_rule

    if rule is None:
        connector_price = _get_connector_price(station_id)
        energy_cost = energy_kwh * connector_price
        return {
            "rule_id": None,
            "rule_name": "Connector Default",
            "pricing_type": "base",
            "price_per_kwh": str(connector_price),
            "energy_cost": str(energy_cost.quantize(Decimal("0.01"))),
            "session_fee": "0.00",
            "idle_fee": "0.00",
            "total": str(energy_cost.quantize(Decimal("0.01"))),
        }

    energy_cost = energy_kwh * rule.price_per_kwh
    idle_fee = Decimal("0.00")

    if duration_minutes > 0 and rule.idle_fee_per_minute > 0:
        grace_minutes = 15
        billable_minutes = max(0, duration_minutes - grace_minutes)
        idle_fee = Decimal(str(billable_minutes)) * rule.idle_fee_per_minute

    total = energy_cost + rule.session_fee + idle_fee

    return {
        "rule_id": rule.id,
        "rule_name": rule.name,
        "pricing_type": rule.pricing_type,
        "price_per_kwh": str(rule.price_per_kwh),
        "energy_cost": str(energy_cost.quantize(Decimal("0.01"))),
        "session_fee": str(rule.session_fee.quantize(Decimal("0.01"))),
        "idle_fee": str(idle_fee.quantize(Decimal("0.01"))),
        "total": str(total.quantize(Decimal("0.01"))),
    }


def _get_time_based_rule(rules, when):
    from apps.pricing.models import PricingType

    weekday = when.strftime("%A").lower()
    time_of_day = when.time()

    peak_rules = rules.filter(pricing_type=PricingType.PEAK)
    if peak_rules.exists():
        from apps.pricing.models import OperatingHours
        hours = OperatingHours.objects.filter(
            station_id=rules.first().station_id,
            day_of_week=weekday,
            is_closed=False,
        ).first()
        if hours and hours.peak_start and hours.peak_end:
            if hours.peak_start <= time_of_day <= hours.peak_end:
                return peak_rules.first()

    weekend_rules = rules.filter(pricing_type=PricingType.WEEKEND)
    if weekend_rules.exists() and when.weekday() >= 5:
        return weekend_rules.first()

    off_peak_rules = rules.filter(pricing_type=PricingType.OFF_PEAK)
    if off_peak_rules.exists():
        return off_peak_rules.first()

    return rules.filter(pricing_type=PricingType.BASE).first()


def _get_connector_price(station_id):
    from apps.stations.models import Connector
    connector = Connector.objects.filter(station_id=station_id).first()
    if connector:
        return connector.price_per_kwh
    return Decimal("0.2500")
