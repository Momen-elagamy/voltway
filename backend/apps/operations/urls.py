from django.urls import path

from apps.operations.views import (
    AdminAnalyticsView,
    AdminNetworkView,
    AdminOperationsView,
    AdminReconciliationView,
)

app_name = "operations"

urlpatterns = [
    path("overview/", AdminOperationsView.as_view(), name="operations_overview"),
    path("reconciliation/", AdminReconciliationView.as_view(), name="operations_reconciliation"),
    path("analytics/", AdminAnalyticsView.as_view(), name="operations_analytics"),
    path("network/", AdminNetworkView.as_view(), name="operations_network"),
]
