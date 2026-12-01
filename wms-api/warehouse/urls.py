from django.urls import path

from warehouse.views import (
    DashboardView,
    LoginView,
    MeView,
    MovementListView,
    PalletListCreateView,
    RefreshView,
    ShuttleView,
    UnloadLocationView,
    UserDetailView,
    UserListCreateView,
    UserSetPasswordView,
    WarehouseView,
)

urlpatterns = [
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/refresh/", RefreshView.as_view(), name="auth-refresh"),
    path("auth/me/", MeView.as_view(), name="auth-me"),
    path("warehouse/", WarehouseView.as_view(), name="warehouse"),
    path("pallets/", PalletListCreateView.as_view(), name="pallets"),
    path("locations/<str:code>/unload/", UnloadLocationView.as_view(), name="location-unload"),
    path("movements/", MovementListView.as_view(), name="movements"),
    path("shuttle/", ShuttleView.as_view(), name="shuttle"),
    path("dashboard/", DashboardView.as_view(), name="dashboard"),
    path("users/", UserListCreateView.as_view(), name="users"),
    path("users/<int:pk>/", UserDetailView.as_view(), name="user-detail"),
    path("users/<int:pk>/set-password/", UserSetPasswordView.as_view(), name="user-set-password"),
]
