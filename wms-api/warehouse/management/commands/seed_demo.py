import os
from datetime import timedelta

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from warehouse.models import (
    DailyOccupancy,
    Location,
    Pallet,
    Shuttle,
    StockMovement,
    User,
    WarehouseState,
)

SAMPLE_PALLETS = [
    ("P-1001", "BC-9001", "Hydraulic Valves", 24, "A2"),
    ("P-1002", "BC-9002", "Steel Bearings", 120, "B2"),
    ("P-1003", "BC-9003", "Control Modules", 18, "B4"),
    ("P-1004", "BC-9004", "Copper Coils", 40, "C1"),
    ("P-1005", "BC-9005", "Sensor Arrays", 65, "C3"),
    ("P-1006", "BC-9006", "Aluminum Brackets", 200, "D2"),
    ("P-1007", "BC-9007", "Servo Motors", 12, "D5"),
    ("P-1008", "BC-9008", "Packaging Film", 50, "E4"),
]

SAMPLE_HISTORY_OCCUPIED = [10, 12, 14, 11, 15, 13]


class Command(BaseCommand):
    help = "Idempotently seed demo accounts, 5x5 warehouse grid, shuttle, and sample data."

    @transaction.atomic
    def handle(self, *args, **options):
        demo_specs = [
            ("EVAL_ADMIN_USERNAME", "EVAL_ADMIN_PASSWORD", "demo_admin", User.Role.ADMIN),
            ("EVAL_AUDITOR_USERNAME", "EVAL_AUDITOR_PASSWORD", "demo_auditor", User.Role.AUDITOR),
            ("EVAL_TECHNICIAN_USERNAME", "EVAL_TECHNICIAN_PASSWORD", "demo_technician", User.Role.TECHNICIAN),
        ]

        tech_user = None
        for user_env, pass_env, default_user, role in demo_specs:
            username = os.environ.get(user_env, default_user).strip()
            password = os.environ.get(pass_env, "").strip()
            if not password:
                raise CommandError(f"Environment variable {pass_env} must be set to seed {username}.")

            user, _ = User.objects.update_or_create(
                username=username,
                defaults={"role": role, "is_active": True},
            )
            user.set_password(password)
            user.save(update_fields=["password"])
            if role == User.Role.TECHNICIAN:
                tech_user = user

        for row in range(1, 6):
            for col in ("A", "B", "C", "D", "E"):
                code = f"{col}{row}"
                Location.objects.update_or_create(
                    code=code,
                    defaults={
                        "col": col,
                        "row": row,
                        "is_transfer_point": (code == "A1"),
                    },
                )

        Shuttle.objects.update_or_create(
            identifier="SH-01",
            defaults={"status": Shuttle.Status.IDLE, "battery_percentage": 87},
        )

        today = timezone.now().date()
        for idx, occ in enumerate(SAMPLE_HISTORY_OCCUPIED):
            day = today - timedelta(days=6 - idx)
            DailyOccupancy.objects.update_or_create(
                date=day,
                defaults={"occupied_count": occ, "free_count": 24 - occ},
            )

        if Pallet.objects.count() == 0 and tech_user is not None:
            for p_num, barcode, item, qty, loc_code in SAMPLE_PALLETS:
                loc = Location.objects.get(code=loc_code)
                Pallet.objects.create(
                    pallet_number=p_num,
                    barcode=barcode,
                    item_name=item,
                    quantity=qty,
                    location=loc,
                    loaded_by=tech_user,
                )
                StockMovement.objects.create(
                    kind=StockMovement.Kind.LOAD,
                    pallet_number=p_num,
                    barcode=barcode,
                    item_name=item,
                    quantity=qty,
                    location_code=loc_code,
                    actor=tech_user,
                )

        WarehouseState.objects.get_or_create(pk=1, defaults={"revision": 1})
        self.stdout.write(self.style.SUCCESS("Demo data seeded successfully."))
