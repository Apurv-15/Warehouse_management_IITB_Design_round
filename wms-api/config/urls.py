from django.contrib import admin
from django.urls import include, path

from warehouse.views import health_view

urlpatterns = [
    path("health/", health_view, name="health"),
    path("admin/", admin.site.urls),
    path("api/", include("warehouse.urls")),
]
