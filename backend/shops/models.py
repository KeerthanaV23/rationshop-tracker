from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.db import models, transaction
from django.db.models import F
from django.db.models.signals import post_save
from django.dispatch import receiver


class User(AbstractUser):
    class Role(models.TextChoices):
        CARD_HOLDER = "card_holder", "Card holder"
        OWNER = "owner", "Shop owner"
        ADMIN = "admin", "Admin"

    role = models.CharField(max_length=12, choices=Role.choices, default=Role.CARD_HOLDER)
    phone = models.CharField(max_length=15, blank=True)  # for SMS / WhatsApp alerts
    language = models.CharField(max_length=2, choices=[("ta", "Tamil"), ("en", "English")], default="ta")


class Shop(models.Model):
    owner = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="shop")
    name_ta = models.CharField(max_length=120)
    name_en = models.CharField(max_length=120)
    area = models.CharField(max_length=80, db_index=True)
    is_approved = models.BooleanField(default=False)  # admin approves new shops

    def __str__(self):
        return self.name_en


class StockItem(models.Model):
    class Item(models.TextChoices):
        RICE = "rice", "Rice"
        SUGAR = "sugar", "Sugar"
        WHEAT = "wheat", "Wheat"
        DAL = "dal", "Toor dal"
        OIL = "oil", "Palm oil"

    shop = models.ForeignKey(Shop, on_delete=models.CASCADE, related_name="stock")
    item = models.CharField(max_length=10, choices=Item.choices)
    quantity = models.PositiveIntegerField(default=0)
    capacity = models.PositiveIntegerField(default=100)  # used for the stock bar
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("shop", "item")

    @property
    def status(self):
        if self.quantity == 0:
            return "out"
        return "low" if self.quantity < self.capacity * 0.25 else "ok"


class ShopQueue(models.Model):
    class Level(models.TextChoices):
        LOW = "low", "Low"
        MEDIUM = "medium", "Medium"
        HIGH = "high", "High"

    shop = models.OneToOneField(Shop, on_delete=models.CASCADE, related_name="queue")
    level = models.CharField(max_length=6, choices=Level.choices, default=Level.LOW)
    now_serving = models.PositiveIntegerField(default=0)
    last_token = models.PositiveIntegerField(default=0)

    def issue_token(self, user):
        """Atomically hand out the next token number (safe under concurrent requests)."""
        with transaction.atomic():
            ShopQueue.objects.filter(pk=self.pk).update(last_token=F("last_token") + 1)
            self.refresh_from_db()
            return Token.objects.create(shop=self.shop, user=user, number=self.last_token)

    def call_next(self):
        ShopQueue.objects.filter(pk=self.pk, now_serving__lt=F("last_token")).update(now_serving=F("now_serving") + 1)
        self.refresh_from_db()
        return self.now_serving

    def reset(self):
        """Start a new day: numbers restart from 0 and today's tokens are cleared."""
        self.now_serving = 0
        self.last_token = 0
        self.save()
        self.shop.tokens.all().delete()


class Token(models.Model):
    shop = models.ForeignKey(Shop, on_delete=models.CASCADE, related_name="tokens")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    number = models.PositiveIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)


class AlertSubscription(models.Model):
    """'Alert me when this item arrives.' One-shot: deleted once the alert is sent."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="alerts")
    shop = models.ForeignKey(Shop, on_delete=models.CASCADE, related_name="alert_subs")
    item = models.CharField(max_length=10, choices=StockItem.Item.choices)

    class Meta:
        unique_together = ("user", "shop", "item")


class Complaint(models.Model):
    class Status(models.TextChoices):
        OPEN = "open", "Open"
        IN_REVIEW = "in_review", "In review"
        RESOLVED = "resolved", "Resolved"

    shop = models.ForeignKey(Shop, on_delete=models.CASCADE, related_name="complaints")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    text = models.TextField()
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.OPEN)
    created_at = models.DateTimeField(auto_now_add=True)


@receiver(post_save, sender=Shop)
def init_shop(sender, instance, created, **kwargs):
    """Every new shop gets a queue and one row per stock item."""
    if created:
        ShopQueue.objects.create(shop=instance)
        StockItem.objects.bulk_create([StockItem(shop=instance, item=i) for i in StockItem.Item.values])
