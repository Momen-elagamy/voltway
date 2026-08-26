from django.apps import AppConfig


class StationsConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.stations"

    def ready(self):
        from apps.stations import signals  # noqa: F401
