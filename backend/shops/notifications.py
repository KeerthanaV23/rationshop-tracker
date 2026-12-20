import logging

from django.conf import settings

from .models import AlertSubscription

log = logging.getLogger("shops")

ITEM_TA = {"rice": "அரிசி", "sugar": "சர்க்கரை", "wheat": "கோதுமை", "dal": "துவரம் பருப்பு", "oil": "பாமாயில்"}
ITEM_EN = {"rice": "Rice", "sugar": "Sugar", "wheat": "Wheat", "dal": "Toor dal", "oil": "Palm oil"}


def send_sms(phone, message):
    """Twilio if configured, otherwise log (so the project runs without any account)."""
    if settings.TWILIO_ACCOUNT_SID and settings.TWILIO_AUTH_TOKEN and phone:
        from twilio.rest import Client  # pip install twilio

        Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN).messages.create(
            to=phone, from_=settings.TWILIO_FROM_NUMBER, body=message
        )
    else:
        log.info("SMS to %s: %s", phone or "(no phone)", message)


def notify_stock_arrival(shop, item):
    """Alert everyone waiting for this item. Returns how many were notified.
    Move this into a Celery task when you add Redis (see README)."""
    subs = AlertSubscription.objects.filter(shop=shop, item=item).select_related("user")
    count = 0
    for sub in subs:
        if sub.user.language == "ta":
            msg = f"{shop.name_ta}: {ITEM_TA[item]} இருப்பு வந்துவிட்டது."
        else:
            msg = f"{shop.name_en}: {ITEM_EN[item]} is now in stock."
        send_sms(sub.user.phone, msg)
        count += 1
    subs.delete()
    return count
