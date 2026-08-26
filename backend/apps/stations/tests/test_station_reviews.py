from decimal import Decimal

from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from apps.reviews.models import Review
from apps.stations.models import Station, StationStatus

User = get_user_model()


class StationReviewsTest(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(
            email="owner@example.com", password="testpass123", role="station_owner",
        )
        self.customer = User.objects.create_user(
            email="driver@example.com", password="testpass123", role="customer",
        )
        self.other = User.objects.create_user(
            email="other@example.com", password="testpass123", role="customer",
        )
        self.station = Station.objects.create(
            owner=self.owner,
            name="Rated Station",
            address="1 Test Rd",
            city="Cairo",
            latitude=Decimal("30.044400"),
            longitude=Decimal("31.235700"),
            status=StationStatus.ACTIVE,
        )

    def _review(self, user, rating, comment="Great"):
        return Review.objects.create(station=self.station, driver=user, rating=rating, comment=comment)

    def test_public_reviews_list(self):
        self._review(self.customer, 4)
        self._review(self.other, 2)
        response = self.client.get(f"/api/v1/stations/{self.station.id}/reviews/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)

    def test_unauthenticated_cannot_review(self):
        response = self.client.post(
            f"/api/v1/stations/{self.station.id}/reviews/",
            {"rating": 5},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_authenticated_user_can_create_review(self):
        self.client.force_authenticate(self.customer)
        response = self.client.post(
            f"/api/v1/stations/{self.station.id}/reviews/",
            {"rating": 5, "comment": "Fast charger"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Review.objects.count(), 1)
        self.assertEqual(response.data["rating"], 5)
        self.assertEqual(response.data["driver"], self.customer.id)

    def test_second_post_updates_same_users_review(self):
        self._review(self.customer, 3)
        self.client.force_authenticate(self.customer)
        response = self.client.post(
            f"/api/v1/stations/{self.station.id}/reviews/",
            {"rating": 4, "comment": "Updated"},
            format="json",
        )
        self.assertIn(response.status_code, (status.HTTP_200_OK,))
        self.assertEqual(Review.objects.count(), 1)
        review = Review.objects.get()
        self.assertEqual(review.rating, 4)
        self.assertEqual(review.comment, "Updated")

    def test_rating_out_of_bounds_rejected(self):
        self.client.force_authenticate(self.customer)
        for bad in (0, 6, -1):
            response = self.client.post(
                f"/api/v1/stations/{self.station.id}/reviews/",
                {"rating": bad},
                format="json",
            )
            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Review.objects.count(), 0)

    def test_missing_rating_rejected(self):
        self.client.force_authenticate(self.customer)
        response = self.client.post(
            f"/api/v1/stations/{self.station.id}/reviews/",
            {"comment": "No stars"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_station_serializers_expose_rating_aggregates(self):
        self._review(self.customer, 5)
        self._review(self.other, 3)
        response = self.client.get("/api/v1/stations/")
        item = next(s for s in response.data["results"] if s["id"] == self.station.id)
        self.assertEqual(item["avg_rating"], 4.0)
        self.assertEqual(item["review_count"], 2)

        detail = self.client.get(f"/api/v1/stations/{self.station.id}/")
        self.assertEqual(detail.data["avg_rating"], 4.0)
        self.assertEqual(detail.data["review_count"], 2)

    def test_station_without_reviews_has_null_rating(self):
        detail = self.client.get(f"/api/v1/stations/{self.station.id}/")
        self.assertIsNone(detail.data["avg_rating"])
        self.assertEqual(detail.data["review_count"], 0)

    def test_unique_constraint_one_review_per_driver_per_station(self):
        from django.db import IntegrityError, transaction

        self._review(self.customer, 4)
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Review.objects.create(station=self.station, driver=self.customer, rating=1)
