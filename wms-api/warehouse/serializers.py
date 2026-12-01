from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from warehouse.models import Pallet, Shuttle, StockMovement, User


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "role", "is_active", "date_joined"]
        read_only_fields = ["id", "date_joined"]


class UserCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ["id", "username", "password", "role", "is_active"]
        read_only_fields = ["id"]

    def validate_password(self, value: str) -> str:
        validate_password(value)
        return value

    def create(self, validated_data):
        password = validated_data.pop("password")
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user


class SetPasswordSerializer(serializers.Serializer):
    password = serializers.CharField(write_only=True, min_length=8)

    def validate_password(self, value: str) -> str:
        validate_password(value)
        return value


class PalletSerializer(serializers.ModelSerializer):
    location_code = serializers.CharField(source="location.code", read_only=True)
    loaded_by_username = serializers.CharField(source="loaded_by.username", read_only=True)

    class Meta:
        model = Pallet
        fields = [
            "id",
            "pallet_number",
            "barcode",
            "item_name",
            "quantity",
            "location_code",
            "loaded_by_username",
            "loaded_at",
        ]


class LoadPalletSerializer(serializers.Serializer):
    pallet_number = serializers.CharField(max_length=64)
    barcode = serializers.CharField(max_length=64)
    item_name = serializers.CharField(max_length=128)
    quantity = serializers.IntegerField(min_value=1, max_value=10000)
    location_code = serializers.CharField(max_length=2)


class StockMovementSerializer(serializers.ModelSerializer):
    actor_username = serializers.CharField(source="actor.username", read_only=True, default=None)

    class Meta:
        model = StockMovement
        fields = [
            "id",
            "kind",
            "pallet_number",
            "barcode",
            "item_name",
            "quantity",
            "location_code",
            "actor_username",
            "created_at",
        ]


class ShuttleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Shuttle
        fields = ["id", "identifier", "status", "battery_percentage", "updated_at"]
