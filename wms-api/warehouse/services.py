from django.db import IntegrityError, transaction
from rest_framework import status

from warehouse.exceptions import DomainError
from warehouse.models import Location, Pallet, StockMovement, User, WarehouseState

MAX_PALLET_QUANTITY = 10000


@transaction.atomic
def load_pallet(
    *,
    pallet_number: str,
    barcode: str,
    item_name: str,
    quantity: int,
    location_code: str,
    actor: User,
) -> Pallet:
    code = location_code.strip().upper()
    try:
        location = Location.objects.select_for_update().get(code=code)
    except Location.DoesNotExist:
        raise DomainError(
            "INVALID_LOCATION",
            f"Location '{code}' does not exist.",
            http_status=status.HTTP_400_BAD_REQUEST,
            field_errors={"location_code": [f"Location '{code}' does not exist."]},
        )

    if location.is_transfer_point:
        raise DomainError(
            "TRANSFER_POINT",
            "A1 is the transfer point and cannot hold stock.",
            http_status=status.HTTP_400_BAD_REQUEST,
            field_errors={"location_code": ["A1 is the transfer point and cannot hold stock."]},
        )

    if Pallet.objects.filter(location=location).exists():
        raise DomainError(
            "LOCATION_OCCUPIED",
            f"Location {code} is already occupied.",
            http_status=status.HTTP_409_CONFLICT,
            field_errors={"location_code": [f"Location {code} is already occupied."]},
        )

    if quantity < 1 or quantity > MAX_PALLET_QUANTITY:
        raise DomainError(
            "INVALID_QUANTITY",
            f"Quantity must be between 1 and {MAX_PALLET_QUANTITY}.",
            http_status=status.HTTP_400_BAD_REQUEST,
            field_errors={"quantity": [f"Quantity must be between 1 and {MAX_PALLET_QUANTITY}."]},
        )

    try:
        with transaction.atomic():
            pallet = Pallet.objects.create(
                pallet_number=pallet_number.strip(),
                barcode=barcode.strip(),
                item_name=item_name.strip(),
                quantity=quantity,
                location=location,
                loaded_by=actor,
            )
    except IntegrityError:
        p_num = pallet_number.strip()
        b_code = barcode.strip()
        field_errors = {}
        conflicts = []
        if Pallet.objects.filter(pallet_number=p_num).exists():
            field_errors["pallet_number"] = [f"Pallet number '{p_num}' already exists in stock."]
            conflicts.append(f"pallet number '{p_num}'")
        if Pallet.objects.filter(barcode=b_code).exists():
            field_errors["barcode"] = [f"Barcode '{b_code}' already exists in stock."]
            conflicts.append(f"barcode '{b_code}'")
        if not conflicts:
            field_errors["pallet_number"] = ["Pallet number or barcode already exists in stock."]
            msg = "A pallet with this pallet number or barcode is already in stock."
        else:
            msg = f"Duplicate {' and '.join(conflicts)} already in stock."
        raise DomainError(
            "DUPLICATE_PALLET",
            msg,
            http_status=status.HTTP_409_CONFLICT,
            field_errors=field_errors,
        )

    StockMovement.objects.create(
        kind=StockMovement.Kind.LOAD,
        pallet_number=pallet.pallet_number,
        barcode=pallet.barcode,
        item_name=pallet.item_name,
        quantity=pallet.quantity,
        location_code=location.code,
        actor=actor,
    )
    WarehouseState.bump_revision()
    return pallet


@transaction.atomic
def unload_pallet(*, location_code: str, actor: User) -> StockMovement:
    code = location_code.strip().upper()
    try:
        location = Location.objects.select_for_update().get(code=code)
    except Location.DoesNotExist:
        raise DomainError(
            "INVALID_LOCATION",
            f"Location '{code}' does not exist.",
            http_status=status.HTTP_404_NOT_FOUND,
        )

    if location.is_transfer_point:
        raise DomainError(
            "TRANSFER_POINT",
            "A1 is the transfer point and holds no stock.",
            http_status=status.HTTP_400_BAD_REQUEST,
        )

    pallet = Pallet.objects.filter(location=location).first()
    if pallet is None:
        raise DomainError(
            "LOCATION_EMPTY",
            f"Location {code} has no pallet to unload.",
            http_status=status.HTTP_409_CONFLICT,
        )

    movement = StockMovement.objects.create(
        kind=StockMovement.Kind.UNLOAD,
        pallet_number=pallet.pallet_number,
        barcode=pallet.barcode,
        item_name=pallet.item_name,
        quantity=pallet.quantity,
        location_code=location.code,
        actor=actor,
    )
    pallet.delete()
    WarehouseState.bump_revision()
    return movement
