from django.contrib.auth.models import AbstractUser
from django.db import models
from django.db.models import F, Q


class User(AbstractUser):
    class Role(models.TextChoices):
        ADMIN = "ADMIN", "Admin"
        AUDITOR = "AUDITOR", "Auditor"
        TECHNICIAN = "TECHNICIAN", "Technician"

    role = models.CharField(
        max_length=16,
        choices=Role.choices,
        default=Role.TECHNICIAN,
    )

    def __str__(self) -> str:
        return f"{self.username} ({self.role})"


class Location(models.Model):
    code = models.CharField(max_length=2, unique=True)
    col = models.CharField(max_length=1)
    row = models.PositiveSmallIntegerField()
    is_transfer_point = models.BooleanField(default=False)

    class Meta:
        ordering = ["row", "col"]
        constraints = [
            models.UniqueConstraint(fields=["col", "row"], name="unique_location_col_row"),
        ]

    def __str__(self) -> str:
        return f"{self.code}{' (Transfer)' if self.is_transfer_point else ''}"


class Pallet(models.Model):
    pallet_number = models.CharField(max_length=64, unique=True)
    barcode = models.CharField(max_length=64, unique=True)
    item_name = models.CharField(max_length=128)
    quantity = models.PositiveIntegerField()
    location = models.OneToOneField(
        Location,
        on_delete=models.PROTECT,
        related_name="pallet",
    )
    loaded_by = models.ForeignKey(
        User,
        on_delete=models.PROTECT,
        related_name="loaded_pallets",
    )
    loaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["location__row", "location__col"]
        constraints = [
            models.CheckConstraint(
                condition=Q(quantity__gte=1),
                name="pallet_quantity_gte_1",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.pallet_number} @ {self.location.code}"


class StockMovement(models.Model):
    class Kind(models.TextChoices):
        LOAD = "LOAD", "Load"
        UNLOAD = "UNLOAD", "Unload"

    kind = models.CharField(max_length=10, choices=Kind.choices)
    pallet_number = models.CharField(max_length=64)
    barcode = models.CharField(max_length=64)
    item_name = models.CharField(max_length=128)
    quantity = models.PositiveIntegerField()
    location_code = models.CharField(max_length=2)
    actor = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name="stock_movements",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]

    def __str__(self) -> str:
        return f"{self.kind} {self.pallet_number} @ {self.location_code}"


class Shuttle(models.Model):
    class Status(models.TextChoices):
        IDLE = "IDLE", "Idle"
        ACTIVE = "ACTIVE", "Active"
        CHARGING = "CHARGING", "Charging"

    identifier = models.CharField(max_length=32, unique=True)
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.IDLE)
    battery_percentage = models.PositiveSmallIntegerField(default=100)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=Q(battery_percentage__gte=0) & Q(battery_percentage__lte=100),
                name="shuttle_battery_0_100",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.identifier} ({self.status}, {self.battery_percentage}%)"


class DailyOccupancy(models.Model):
    date = models.DateField(unique=True)
    occupied_count = models.PositiveSmallIntegerField()
    free_count = models.PositiveSmallIntegerField()

    class Meta:
        ordering = ["date"]

    def __str__(self) -> str:
        return f"{self.date}: {self.occupied_count} occupied / {self.free_count} free"


class WarehouseState(models.Model):
    revision = models.PositiveIntegerField(default=1)

    @classmethod
    def get_revision(cls) -> int:
        obj, _ = cls.objects.get_or_create(pk=1, defaults={"revision": 1})
        return obj.revision

    @classmethod
    def bump_revision(cls) -> int:
        cls.objects.get_or_create(pk=1, defaults={"revision": 1})
        cls.objects.filter(pk=1).update(revision=F("revision") + 1)
        return cls.objects.get(pk=1).revision
