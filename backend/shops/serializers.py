from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import AlertSubscription, Complaint, Shop, ShopQueue, StockItem, Token, User


class StockItemSerializer(serializers.ModelSerializer):
    status = serializers.ReadOnlyField()

    class Meta:
        model = StockItem
        fields = ["item", "quantity", "capacity", "status", "updated_at"]


class QueueSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShopQueue
        fields = ["level", "now_serving", "last_token"]


class ShopSerializer(serializers.ModelSerializer):
    queue = QueueSerializer(read_only=True)
    stock = StockItemSerializer(many=True, read_only=True)

    class Meta:
        model = Shop
        fields = ["id", "name_ta", "name_en", "area", "queue", "stock"]


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    role = serializers.ChoiceField(choices=["card_holder", "owner"], default="card_holder")
    shop_name_en = serializers.CharField(write_only=True, required=False)
    shop_name_ta = serializers.CharField(write_only=True, required=False)
    shop_area = serializers.CharField(write_only=True, required=False)

    class Meta:
        model = User
        fields = ["username", "password", "phone", "language", "role", "shop_name_en", "shop_name_ta", "shop_area"]

    def validate_password(self, value):
        validate_password(value)
        return value

    def validate(self, data):
        if data.get("role") == "owner":
            missing = [f for f in ("shop_name_en", "shop_name_ta", "shop_area") if not data.get(f)]
            if missing:
                raise serializers.ValidationError({f: "Required for shop owners." for f in missing})
        return data

    def create(self, validated):
        shop = {k: validated.pop(k, None) for k in ("shop_name_en", "shop_name_ta", "shop_area")}
        user = User.objects.create_user(**validated)
        if user.role == "owner":  # needs admin approval before it shows publicly
            Shop.objects.create(owner=user, name_en=shop["shop_name_en"], name_ta=shop["shop_name_ta"], area=shop["shop_area"])
        return user


class TokenSerializer(serializers.ModelSerializer):
    shop_name = serializers.CharField(source="shop.name_en", read_only=True)
    now_serving = serializers.IntegerField(source="shop.queue.now_serving", read_only=True)
    est_wait_minutes = serializers.SerializerMethodField()

    class Meta:
        model = Token
        fields = ["id", "shop", "shop_name", "number", "now_serving", "est_wait_minutes", "created_at"]

    def get_est_wait_minutes(self, obj):
        return max(0, obj.number - obj.shop.queue.now_serving) * 3


class AlertSerializer(serializers.ModelSerializer):
    class Meta:
        model = AlertSubscription
        fields = ["shop", "item"]


class ComplaintSerializer(serializers.ModelSerializer):
    class Meta:
        model = Complaint
        fields = ["id", "shop", "text", "status", "created_at"]
        read_only_fields = ["status", "created_at"]
