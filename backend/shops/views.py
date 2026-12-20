from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import AlertSubscription, Complaint, Shop, ShopQueue, StockItem, Token
from .notifications import notify_stock_arrival
from .permissions import IsCardHolder, IsOwner
from .serializers import (AlertSerializer, ComplaintSerializer, RegisterSerializer, ShopSerializer,
                          StockItemSerializer, TokenSerializer)


def approved_shops():
    return Shop.objects.filter(is_approved=True).select_related("queue").prefetch_related("stock")


def owned_shop(request, pk):
    shop = get_object_or_404(Shop, pk=pk)
    if shop.owner_id != request.user.id:
        raise PermissionDenied("You can only manage your own shop.")
    return shop


class MeView(APIView):
    """Who am I? The frontend calls this after login to pick the right screen."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        u = request.user
        shop = Shop.objects.filter(owner=u).first()
        return Response({"id": u.id, "username": u.username, "role": u.role, "phone": u.phone, "language": u.language,
                         "shop_id": shop.id if shop else None, "shop_approved": shop.is_approved if shop else None})


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


class ShopListView(generics.ListAPIView):
    serializer_class = ShopSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        qs = approved_shops()
        area = self.request.query_params.get("area")
        return qs.filter(area__icontains=area) if area else qs


class ShopDetailView(generics.RetrieveAPIView):
    serializer_class = ShopSerializer
    permission_classes = [AllowAny]
    queryset = approved_shops()


class StockUpdateView(APIView):
    """PATCH {"quantity": 120, "capacity": 500(optional)}. Owner of the shop only."""
    permission_classes = [IsOwner]

    def patch(self, request, pk, item):
        shop = owned_shop(request, pk)
        stock = get_object_or_404(StockItem, shop=shop, item=item)
        try:
            quantity = int(request.data["quantity"])
            capacity = int(request.data.get("capacity", stock.capacity))
        except (KeyError, TypeError, ValueError):
            raise ValidationError({"quantity": "A whole number is required."})
        if quantity < 0 or capacity < 1:
            raise ValidationError("Quantity and capacity must be positive.")
        was_empty = stock.quantity == 0
        stock.quantity, stock.capacity = quantity, max(capacity, quantity)
        stock.save()
        notified = notify_stock_arrival(shop, item) if was_empty and quantity > 0 else 0
        return Response({**StockItemSerializer(stock).data, "notified": notified})


class QueueLevelView(APIView):
    """PATCH {"level": "low|medium|high"}"""
    permission_classes = [IsOwner]

    def patch(self, request, pk):
        queue = owned_shop(request, pk).queue
        level = request.data.get("level")
        if level not in ShopQueue.Level.values:
            raise ValidationError({"level": f"Use one of {ShopQueue.Level.values}."})
        queue.level = level
        queue.save()
        return Response({"level": queue.level})


class CallNextView(APIView):
    permission_classes = [IsOwner]

    def post(self, request, pk):
        queue = owned_shop(request, pk).queue
        return Response({"now_serving": queue.call_next(), "last_token": queue.last_token})


class ResetQueueView(APIView):
    permission_classes = [IsOwner]

    def post(self, request, pk):
        owned_shop(request, pk).queue.reset()
        return Response({"now_serving": 0, "last_token": 0})


class TokenView(APIView):
    """Card holder takes a token. Calling again returns the same active token."""
    permission_classes = [IsCardHolder]

    def post(self, request, pk):
        shop = get_object_or_404(approved_shops(), pk=pk)
        queue = shop.queue
        existing = (Token.objects.filter(shop=shop, user=request.user, created_at__date=timezone.localdate(),
                                         number__gt=queue.now_serving).order_by("-number").first())
        if existing:
            return Response(TokenSerializer(existing).data)
        token = queue.issue_token(request.user)
        return Response(TokenSerializer(token).data, status=status.HTTP_201_CREATED)


class AlertToggleView(APIView):
    """POST {"item": "rice"} subscribes; posting again unsubscribes."""
    permission_classes = [IsCardHolder]

    def post(self, request, pk):
        shop = get_object_or_404(approved_shops(), pk=pk)
        item = request.data.get("item")
        if item not in StockItem.Item.values:
            raise ValidationError({"item": f"Use one of {StockItem.Item.values}."})
        sub, created = AlertSubscription.objects.get_or_create(user=request.user, shop=shop, item=item)
        if not created:
            sub.delete()
        return Response({"subscribed": created})


class MyTokensView(generics.ListAPIView):
    serializer_class = TokenSerializer

    def get_queryset(self):
        return (Token.objects.filter(user=self.request.user, created_at__date=timezone.localdate())
                .select_related("shop__queue").order_by("-created_at"))


class MyAlertsView(generics.ListAPIView):
    serializer_class = AlertSerializer

    def get_queryset(self):
        return AlertSubscription.objects.filter(user=self.request.user)


class ComplaintView(generics.ListCreateAPIView):
    serializer_class = ComplaintSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role == "owner":
            return Complaint.objects.filter(shop__owner=user)
        if user.role == "admin":
            return Complaint.objects.all()
        return Complaint.objects.filter(user=user)

    def perform_create(self, serializer):
        if self.request.user.role != "card_holder":
            raise PermissionDenied("Only card holders can file complaints.")
        serializer.save(user=self.request.user)
