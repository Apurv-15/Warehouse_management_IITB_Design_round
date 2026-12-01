import os
from unittest.mock import patch

from django.core.management import call_command
from django.test import TestCase
from rest_framework.test import APIClient

from warehouse.exceptions import DomainError
from warehouse.models import Location, Pallet, Shuttle, StockMovement, User, WarehouseState
from warehouse.services import load_pallet


class WarehouseApiTests(TestCase):
    def setUp(self):
        self.env_patch = patch.dict(
            os.environ,
            {
                "EVAL_ADMIN_USERNAME": "demo_admin",
                "EVAL_ADMIN_PASSWORD": "AdminTestPassword123!",
                "EVAL_AUDITOR_USERNAME": "demo_auditor",
                "EVAL_AUDITOR_PASSWORD": "AuditorTestPassword123!",
                "EVAL_TECHNICIAN_USERNAME": "demo_technician",
                "EVAL_TECHNICIAN_PASSWORD": "TechTestPassword123!",
            },
        )
        self.env_patch.start()
        call_command("seed_demo")

        self.admin = User.objects.get(username="demo_admin")
        self.auditor = User.objects.get(username="demo_auditor")
        self.tech = User.objects.get(username="demo_technician")

    def tearDown(self):
        self.env_patch.stop()

    def _auth_client(self, user: User) -> APIClient:
        client = APIClient()
        client.force_authenticate(user=user)
        return client

    def test_seed_demo_is_idempotent(self):
        pallet_count = Pallet.objects.count()
        user_count = User.objects.count()
        call_command("seed_demo")
        self.assertEqual(Pallet.objects.count(), pallet_count)
        self.assertEqual(User.objects.count(), user_count)
        self.assertEqual(Location.objects.count(), 25)
        self.assertEqual(Shuttle.objects.count(), 1)

    def test_load_and_unload_workflow_and_etag(self):
        client = self._auth_client(self.tech)
        res = client.get("/api/warehouse/")
        self.assertEqual(res.status_code, 200)
        etag1 = res.headers["ETag"]

        # Unchanged poll returns 304
        res_304 = client.get("/api/warehouse/", HTTP_IF_NONE_MATCH=etag1)
        self.assertEqual(res_304.status_code, 304)

        # Load into free slot A3
        load_res = client.post(
            "/api/pallets/",
            {
                "pallet_number": "P-TEST-1",
                "barcode": "BC-TEST-1",
                "item_name": "Test Item",
                "quantity": 10,
                "location_code": "A3",
            },
            format="json",
        )
        self.assertEqual(load_res.status_code, 201)

        # ETag changed
        res2 = client.get("/api/warehouse/", HTTP_IF_NONE_MATCH=etag1)
        self.assertEqual(res2.status_code, 200)
        self.assertNotEqual(res2.headers["ETag"], etag1)

        # Unload A3
        unload_res = client.post("/api/locations/A3/unload/")
        self.assertEqual(unload_res.status_code, 200)
        self.assertFalse(Pallet.objects.filter(location__code="A3").exists())

    def test_load_validation_and_conflicts(self):
        client = self._auth_client(self.tech)

        # Cannot load to A1
        res_a1 = client.post(
            "/api/pallets/",
            {
                "pallet_number": "P-A1",
                "barcode": "BC-A1",
                "item_name": "Item",
                "quantity": 5,
                "location_code": "A1",
            },
            format="json",
        )
        self.assertEqual(res_a1.status_code, 400)
        self.assertEqual(res_a1.json()["error"]["code"], "TRANSFER_POINT")

        # Cannot load to occupied slot A2
        res_occ = client.post(
            "/api/pallets/",
            {
                "pallet_number": "P-OCC",
                "barcode": "BC-OCC",
                "item_name": "Item",
                "quantity": 5,
                "location_code": "A2",
            },
            format="json",
        )
        self.assertEqual(res_occ.status_code, 409)
        self.assertEqual(res_occ.json()["error"]["code"], "LOCATION_OCCUPIED")

        # Duplicate pallet number
        res_dup = client.post(
            "/api/pallets/",
            {
                "pallet_number": "P-1001",
                "barcode": "BC-NEW",
                "item_name": "Item",
                "quantity": 5,
                "location_code": "A3",
            },
            format="json",
        )
        self.assertEqual(res_dup.status_code, 409)
        self.assertEqual(res_dup.json()["error"]["code"], "DUPLICATE_PALLET")

        # Unload empty slot
        res_empty = client.post("/api/locations/A3/unload/")
        self.assertEqual(res_empty.status_code, 409)
        self.assertEqual(res_empty.json()["error"]["code"], "LOCATION_EMPTY")

    def test_load_atomicity_rolls_back_on_movement_failure(self):
        before_count = Pallet.objects.count()
        with patch.object(StockMovement.objects, "create", side_effect=RuntimeError("db fail")):
            with self.assertRaises(RuntimeError):
                load_pallet(
                    pallet_number="P-ATOMIC",
                    barcode="BC-ATOMIC",
                    item_name="Atomic",
                    quantity=1,
                    location_code="A3",
                    actor=self.tech,
                )
        self.assertEqual(Pallet.objects.count(), before_count)

    def test_permission_matrix(self):
        anon = APIClient()
        self.assertEqual(anon.get("/health/").status_code, 200)
        self.assertEqual(anon.get("/api/warehouse/").status_code, 401)

        auditor_client = self._auth_client(self.auditor)
        self.assertEqual(auditor_client.get("/api/warehouse/").status_code, 200)
        self.assertEqual(auditor_client.get("/api/shuttle/").status_code, 200)
        self.assertEqual(auditor_client.get("/api/dashboard/").status_code, 200)
        self.assertEqual(auditor_client.post("/api/pallets/", {}, format="json").status_code, 403)
        self.assertEqual(auditor_client.post("/api/locations/A2/unload/").status_code, 403)
        self.assertEqual(auditor_client.get("/api/users/").status_code, 403)

        tech_client = self._auth_client(self.tech)
        self.assertEqual(tech_client.get("/api/warehouse/").status_code, 200)
        self.assertEqual(tech_client.get("/api/shuttle/").status_code, 200)
        self.assertEqual(tech_client.get("/api/dashboard/").status_code, 403)
        self.assertEqual(tech_client.get("/api/users/").status_code, 403)

        admin_client = self._auth_client(self.admin)
        self.assertEqual(admin_client.get("/api/dashboard/").status_code, 200)
        self.assertEqual(admin_client.get("/api/users/").status_code, 200)
