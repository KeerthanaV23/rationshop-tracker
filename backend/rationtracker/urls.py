from django.contrib import admin
from django.shortcuts import redirect
from django.urls import include, path

urlpatterns = [
    path("", lambda request: redirect("/api/shops/")),
    path("admin/", admin.site.urls),
    path("api/", include("shops.urls")),
]
