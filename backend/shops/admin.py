from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import AlertSubscription, Complaint, Shop, ShopQueue, StockItem, Token, User


@admin.register(User)
class RationUserAdmin(UserAdmin):
    fieldsets = UserAdmin.fieldsets + (("Ration tracker", {"fields": ("role", "phone", "language")}),)
    list_display = ("username", "role", "phone", "is_staff")


@admin.register(Shop)
class ShopAdmin(admin.ModelAdmin):
    list_display = ("name_en", "area", "owner", "is_approved")
    list_filter = ("is_approved", "area")
    actions = ["approve"]

    @admin.action(description="Approve selected shops")
    def approve(self, request, queryset):
        queryset.update(is_approved=True)


admin.site.register([StockItem, ShopQueue, Token, AlertSubscription, Complaint])
