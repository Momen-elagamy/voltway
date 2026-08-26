import pytest
from rest_framework.test import APIClient

pytestmark = pytest.mark.django_db


class TestAuthThrottling:
    def test_login_throttled_after_limit(self, db):
        """Scoped 'auth' throttle (30/min) returns 429 once exhausted."""
        client = APIClient()
        statuses = []
        for _ in range(35):
            resp = client.post(
                "/api/v1/auth/login/",
                {"email": "nobody@example.com", "password": "wrongpass"},
                content_type="application/json",
            )
            statuses.append(resp.status_code)
        assert 429 in statuses
