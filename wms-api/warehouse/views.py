from datetime import timedelta

from django.db import connection
from django.db.models import Q
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from warehouse.exceptions import DomainError
from warehouse.models import (
    DailyOccupancy,
    Location,
    Pallet,
    Shuttle,
    StockMovement,
    User,
    WarehouseState,
)
from warehouse.permissions import IsAdminRole, IsAuditorOrAdmin, IsTechnicianOrAdmin
from warehouse.serializers import (
    LoadPalletSerializer,
    PalletSerializer,
    SetPasswordSerializer,
    ShuttleSerializer,
    StockMovementSerializer,
    UserCreateSerializer,
    UserSerializer,
)
from warehouse.services import load_pallet, unload_pallet


@api_view(["GET"])
@permission_classes([AllowAny])
def health_view(request):
    connection.ensure_connection()
    return Response({"status": "ok"})


class LoginView(TokenObtainPairView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        if response.status_code == 200:
            user = User.objects.get(username=request.data.get("username"))
            user.last_login = timezone.now()
            user.save(update_fields=["last_login"])
            response.data["user"] = UserSerializer(user).data
        return response


class RefreshView(TokenRefreshView):
    pass


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)


class WarehouseView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        revision = WarehouseState.get_revision()
        etag = f'"{revision}"'
        if request.headers.get("If-None-Match") == etag:
            return HttpResponse(status=status.HTTP_304_NOT_MODIFIED, headers={"ETag": etag})

        locations = Location.objects.select_related("pallet", "pallet__loaded_by").all()
        loc_data = []
        occupied = 0
        for loc in locations:
            pallet_data = None
            if hasattr(loc, "pallet"):
                pallet_data = PalletSerializer(loc.pallet).data
                if not loc.is_transfer_point:
                    occupied += 1
            loc_data.append(
                {
                    "code": loc.code,
                    "col": loc.col,
                    "row": loc.row,
                    "is_transfer_point": loc.is_transfer_point,
                    "occupied": pallet_data is not None,
                    "pallet": pallet_data,
                }
            )

        total_storage = 24
        resp = Response(
            {
                "revision": revision,
                "summary": {
                    "total_storage": total_storage,
                    "occupied": occupied,
                    "free": total_storage - occupied,
                },
                "locations": loc_data,
            }
        )
        resp["ETag"] = etag
        return resp


class PalletListCreateView(generics.ListAPIView):
    serializer_class = PalletSerializer

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsTechnicianOrAdmin()]
        return [IsAuditorOrAdmin()]

    def get_queryset(self):
        qs = Pallet.objects.select_related("location", "loaded_by").all()
        search = self.request.query_params.get("search", "").strip()
        if search:
            qs = qs.filter(
                Q(pallet_number__icontains=search)
                | Q(barcode__icontains=search)
                | Q(item_name__icontains=search)
                | Q(location__code__icontains=search)
            )
        return qs

    def post(self, request, *args, **kwargs):
        serializer = LoadPalletSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        pallet = load_pallet(
            pallet_number=serializer.validated_data["pallet_number"],
            barcode=serializer.validated_data["barcode"],
            item_name=serializer.validated_data["item_name"],
            quantity=serializer.validated_data["quantity"],
            location_code=serializer.validated_data["location_code"],
            actor=request.user,
        )
        return Response(PalletSerializer(pallet).data, status=status.HTTP_201_CREATED)


class UnloadLocationView(APIView):
    permission_classes = [IsTechnicianOrAdmin]

    def post(self, request, code: str):
        movement = unload_pallet(location_code=code, actor=request.user)
        return Response(StockMovementSerializer(movement).data, status=status.HTTP_200_OK)


class MovementListView(generics.ListAPIView):
    permission_classes = [IsAuditorOrAdmin]
    serializer_class = StockMovementSerializer
    queryset = StockMovement.objects.select_related("actor").all()


class ShuttleView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        shuttle = Shuttle.objects.first()
        if not shuttle:
            raise DomainError("SHUTTLE_NOT_FOUND", "No shuttle configured.", status.HTTP_404_NOT_FOUND)
        return Response(ShuttleSerializer(shuttle).data)


class DashboardView(APIView):
    permission_classes = [IsAuditorOrAdmin]

    def get(self, request):
        today = timezone.now().date()
        occupied_now = Pallet.objects.filter(location__is_transfer_point=False).count()
        total_storage = 24
        free_now = total_storage - occupied_now

        past_snapshots = {
            snap.date: snap
            for snap in DailyOccupancy.objects.filter(
                date__gte=today - timedelta(days=6),
                date__lt=today,
            )
        }

        history = []
        for offset in range(6, 0, -1):
            d = today - timedelta(days=offset)
            snap = past_snapshots.get(d)
            occ = snap.occupied_count if snap else 0
            history.append(
                {
                    "date": d.isoformat(),
                    "occupied_count": occ,
                    "free_count": total_storage - occ,
                    "sample": True,
                }
            )
        history.append(
            {
                "date": today.isoformat(),
                "occupied_count": occupied_now,
                "free_count": free_now,
                "sample": False,
            }
        )

        recent_movements = StockMovement.objects.select_related("actor").all()[:10]
        return Response(
            {
                "current": {
                    "total_storage": total_storage,
                    "occupied": occupied_now,
                    "free": free_now,
                },
                "history": history,
                "recent_movements": StockMovementSerializer(recent_movements, many=True).data,
            }
        )


class UserListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAdminRole]
    queryset = User.objects.all().order_by("id")

    def get_serializer_class(self):
        if self.request.method == "POST":
            return UserCreateSerializer
        return UserSerializer


class UserDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAdminRole]
    serializer_class = UserSerializer
    queryset = User.objects.all()

    def patch(self, request, *args, **kwargs):
        target = self.get_object()
        new_active = request.data.get("is_active", target.is_active)
        new_role = request.data.get("role", target.role)

        if target.id == request.user.id and new_active is False:
            raise DomainError(
                "SELF_DEACTIVATE",
                "You cannot deactivate your own account.",
                status.HTTP_400_BAD_REQUEST,
            )

        if target.role == User.Role.ADMIN and (new_active is False or new_role != User.Role.ADMIN):
            active_admins = User.objects.filter(role=User.Role.ADMIN, is_active=True).exclude(pk=target.pk).count()
            if active_admins == 0:
                raise DomainError(
                    "LAST_ADMIN",
                    "Cannot remove or demote the last active admin.",
                    status.HTTP_400_BAD_REQUEST,
                )

        return super().partial_update(request, *args, **kwargs)


class UserSetPasswordView(APIView):
    permission_classes = [IsAdminRole]

    def post(self, request, pk: int):
        target = generics.get_object_or_404(User, pk=pk)
        serializer = SetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        target.set_password(serializer.validated_data["password"])
        target.save(update_fields=["password"])
        return Response({"status": "password_updated"})
