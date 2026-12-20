# Ration Shop Tracker (நியாய விலைக் கடை நிலவரம்)

Live stock and queue tracker for Tamil Nadu ration (PDS) shops. Card holders see what is in stock and how long the queue is, take a digital token, and get an SMS when an item they are waiting for arrives. Shop owners update stock, set the queue level and call tokens.

**Stack:** Django 5, Django REST Framework, JWT auth (SimpleJWT), SQLite (local) / PostgreSQL (Render), Twilio SMS (optional), static prototype UI (Tamil + English).

## Run locally

```bash
python -m venv venv
source venv/bin/activate            # Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo          # 3 shops + demo users
python manage.py createsuperuser    # for /admin/
python manage.py runserver
python manage.py test               # 7 tests
```

Demo logins (password `demo1234`): `owner1`, `owner2`, `owner3` (shop owners) and `demo_user` (card holder).

## API

| Method | Endpoint | Who | What |
|---|---|---|---|
| POST | `/api/auth/register/` | anyone | Register as `card_holder` or `owner` (owner needs `shop_name_en`, `shop_name_ta`, `shop_area`; shop stays hidden until an admin approves it) |
| POST | `/api/auth/token/` | anyone | Login, returns `access` and `refresh` JWT |
| GET | `/api/shops/?area=` | anyone | Approved shops with queue and stock |
| GET | `/api/shops/<id>/` | anyone | One shop |
| PATCH | `/api/shops/<id>/stock/<item>/` | owner | `{"quantity": 120}`. When stock goes 0 to positive, subscribers are alerted |
| PATCH | `/api/shops/<id>/queue/` | owner | `{"level": "low\|medium\|high"}` |
| POST | `/api/shops/<id>/queue/call-next/` | owner | Advance now-serving |
| POST | `/api/shops/<id>/queue/reset/` | owner | New day: clears tokens |
| POST | `/api/shops/<id>/token/` | card holder | Take a token (repeat call returns the same active token) |
| POST | `/api/shops/<id>/alerts/` | card holder | `{"item": "rice"}` toggles "alert me" |
| GET | `/api/me/tokens/`, `/api/me/alerts/` | logged in | My tokens and alerts |
| GET/POST | `/api/complaints/` | logged in | Card holders file; owners see their shop's; admin sees all |

Items: `rice`, `sugar`, `wheat`, `dal`, `oil`.

Quick try:

```bash
curl -X POST localhost:8000/api/auth/token/ -H "Content-Type: application/json" -d '{"username":"owner1","password":"demo1234"}'
curl -X PATCH localhost:8000/api/shops/1/stock/wheat/ -H "Authorization: Bearer <access>" -H "Content-Type: application/json" -d '{"quantity":150,"capacity":200}'
```

## Design notes

- **Race-safe tokens:** `ShopQueue.issue_token` uses `F()` inside a transaction, so two people taking a token at the same moment never get the same number.
- **Role permissions:** owners can only touch their own shop (`owned_shop`), card holders cannot edit stock. Covered by tests.
- **Admin approval:** new owner shops are hidden until approved in `/admin/`.
- **Alerts:** `notifications.notify_stock_arrival` sends SMS through Twilio when `TWILIO_*` env vars are set, otherwise logs to the console. Subscriptions are one-shot.
- Every new `Shop` automatically gets a queue and 5 stock rows (signal in `models.py`).

## Connect the prototype UI

`frontend_prototype/index.html` is the Tamil/English UI. It currently keeps data in the browser. To make it live, replace the local-state actions with `fetch` calls, for example:

```js
const API = "http://localhost:8000/api";
const shops = await (await fetch(`${API}/shops/`)).json();
await fetch(`${API}/shops/${id}/token/`, { method: "POST", headers: { Authorization: `Bearer ${access}` } });
```

When you move it into React, keep the same API layer and add a login screen.

## Deploy on Render

1. Push to GitHub. Create a **PostgreSQL** instance and a **Web Service**.
2. Build command `./build.sh`, start command `gunicorn rationtracker.wsgi`.
3. Environment: `SECRET_KEY`, `DEBUG=0`, `DATABASE_URL`, `ALLOWED_HOSTS=your-app.onrender.com`, `CORS_ALLOWED_ORIGINS=https://your-frontend.netlify.app`. Optional: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`.
4. Run `python manage.py seed_demo` once in the Render shell if you want demo data.

## Next steps

1. React frontend using this API (login, owner dashboard, card holder view, react-i18next).
2. Celery + Redis so alerts send in the background.
3. WhatsApp Cloud API alongside SMS.
4. Pilot with a real ration shop and record feedback here.
5. Docker, GitHub Actions CI (`manage.py test`), API docs with drf-spectacular.

## Resume bullet

Built a bilingual (Tamil/English) PDS stock and queue tracker with Django REST Framework and JWT role-based access; race-safe token numbering, admin-approved shops, and automated SMS alerts on stock arrival; covered by automated tests and deployed on Render.
