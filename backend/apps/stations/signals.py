from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from apps.stations.models import Station
from apps.stations.views import invalidate_cities_cache


@receiver(post_save, sender=Station)
@receiver(post_delete, sender=Station)
def invalidate_station_caches(sender, **kwargs):
    try:
        invalidate_cities_cache()
    except Exception:
        pass
