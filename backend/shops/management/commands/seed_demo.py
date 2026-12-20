from django.core.management.base import BaseCommand

from shops.models import AlertSubscription, Shop, User

DEMO = [
    ("owner1", "அண்ணா நகர் கடை", "Anna Nagar Shop", "Anna Nagar", "medium", 12, 18,
     {"rice": (420, 500), "sugar": (40, 100), "wheat": (0, 200), "dal": (85, 150), "oil": (120, 150)}),
    ("owner2", "திருப்போரூர் கடை", "Thiruporur Shop", "Thiruporur", "low", 5, 7,
     {"rice": (300, 400), "sugar": (90, 100), "wheat": (150, 200), "dal": (0, 120), "oil": (60, 100)}),
    ("owner3", "கேளம்பாக்கம் கடை", "Kelambakkam Shop", "Kelambakkam", "high", 31, 52,
     {"rice": (60, 500), "sugar": (0, 100), "wheat": (20, 200), "dal": (10, 150), "oil": (0, 100)}),
]


class Command(BaseCommand):
    help = "Create demo shops, owners (owner1..3 / demo1234) and a card holder (demo_user / demo1234)."

    def handle(self, *args, **opts):
        holder, _ = User.objects.get_or_create(username="demo_user", defaults={"role": "card_holder", "phone": "+910000000000"})
        holder.set_password("demo1234"); holder.save()
        for username, ta, en, area, level, serving, last, stock in DEMO:
            owner, _ = User.objects.get_or_create(username=username, defaults={"role": "owner"})
            owner.role = "owner"; owner.set_password("demo1234"); owner.save()
            shop, _ = Shop.objects.update_or_create(owner=owner, defaults={"name_ta": ta, "name_en": en, "area": area, "is_approved": True})
            q = shop.queue
            q.level, q.now_serving, q.last_token = level, serving, last
            q.save()
            for item, (qty, cap) in stock.items():
                shop.stock.filter(item=item).update(quantity=qty, capacity=cap)
        first = Shop.objects.filter(is_approved=True).first()
        AlertSubscription.objects.get_or_create(user=holder, shop=first, item="wheat")
        self.stdout.write(self.style.SUCCESS("Demo data ready. Admin: python manage.py createsuperuser"))
