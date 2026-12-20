from django.core.management import call_command
from rest_framework.test import APITestCase

from .models import AlertSubscription, Shop, User


class RationTrackerTests(APITestCase):
    def setUp(self):
        call_command("seed_demo")
        self.shop = Shop.objects.get(owner__username="owner1")
        self.owner = self.shop.owner
        self.holder = User.objects.get(username="demo_user")

    def test_public_shop_list_has_stock_and_queue(self):
        res = self.client.get("/api/shops/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data), 3)
        self.assertIn("queue", res.data[0])
        self.assertEqual(len(res.data[0]["stock"]), 5)

    def test_owner_register_creates_unapproved_shop(self):
        res = self.client.post("/api/auth/register/", {"username": "newowner", "password": "Str0ng-pass!", "role": "owner",
                               "shop_name_en": "New", "shop_name_ta": "புதிய", "shop_area": "Adyar"})
        self.assertEqual(res.status_code, 201)
        self.assertFalse(Shop.objects.get(owner__username="newowner").is_approved)

    def test_card_holder_cannot_update_stock(self):
        self.client.force_authenticate(self.holder)
        res = self.client.patch(f"/api/shops/{self.shop.id}/stock/rice/", {"quantity": 10})
        self.assertEqual(res.status_code, 403)

    def test_other_owner_cannot_update_stock(self):
        self.client.force_authenticate(User.objects.get(username="owner2"))
        res = self.client.patch(f"/api/shops/{self.shop.id}/stock/rice/", {"quantity": 10})
        self.assertEqual(res.status_code, 403)

    def test_stock_arrival_notifies_subscribers_once(self):
        self.client.force_authenticate(self.owner)
        res = self.client.patch(f"/api/shops/{self.shop.id}/stock/wheat/", {"quantity": 150, "capacity": 200})
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["notified"], 1)
        self.assertFalse(AlertSubscription.objects.filter(shop=self.shop, item="wheat").exists())

    def test_token_flow(self):
        self.client.force_authenticate(self.holder)
        first = self.client.post(f"/api/shops/{self.shop.id}/token/")
        self.assertEqual(first.status_code, 201)
        self.assertEqual(first.data["number"], 19)
        again = self.client.post(f"/api/shops/{self.shop.id}/token/")
        self.assertEqual(again.data["number"], 19)  # same active token
        self.client.force_authenticate(self.owner)
        nxt = self.client.post(f"/api/shops/{self.shop.id}/queue/call-next/")
        self.assertEqual(nxt.data["now_serving"], 13)

    def test_alert_toggle(self):
        self.client.force_authenticate(self.holder)
        url = f"/api/shops/{self.shop.id}/alerts/"
        self.assertTrue(self.client.post(url, {"item": "rice"}).data["subscribed"])
        self.assertFalse(self.client.post(url, {"item": "rice"}).data["subscribed"])

    def test_me_endpoint_reports_role_and_shop(self):
        self.client.force_authenticate(self.owner)
        res = self.client.get("/api/me/")
        self.assertEqual(res.data["role"], "owner")
        self.assertEqual(res.data["shop_id"], self.shop.id)
        self.assertTrue(res.data["shop_approved"])
        self.client.force_authenticate(self.holder)
        self.assertIsNone(self.client.get("/api/me/").data["shop_id"])
