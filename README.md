<div align="center">

# 🌾 Ration Shop Tracker
### நியாய விலைக் கடை நிலவரம்

**Live stock and queue status for Tamil Nadu ration (PDS) shops. Bilingual, installable on Android and iPhone, with SMS alerts when an item arrives.**

![Django](https://img.shields.io/badge/Django-5-092E20?logo=django&logoColor=white)
![DRF](https://img.shields.io/badge/DRF-JWT-A30000)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-installable-5A0FC8?logo=pwa&logoColor=white)
![i18n](https://img.shields.io/badge/Tamil%20%2B%20English-i18n-ffb703)
![Tests](https://img.shields.io/badge/tests-8%20backend%20%7C%203%20frontend-2fbf71)

[**Live demo**](https://YOUR-SITE.netlify.app) · [**API**](https://YOUR-API.onrender.com/api/shops/) · [**Portfolio**](https://keerthanavportfolio.netlify.app)

</div>

---

## The problem

Families go to the ration shop and find out on arrival that rice, sugar or dal is out of stock, or that the queue is an hour long. Shop owners have no simple way to tell their card holders when stock arrives.

**Ration Shop Tracker** fixes both sides:

- **Card holders** see what is in stock and how long the queue is *before* leaving home, take a digital token, and get an SMS the moment an item they are waiting for arrives.
- **Shop owners** update stock in a few taps, set the queue level and call the next token.
- **Admins** approve new shops and handle complaints.

## Features

| Card holder | Shop owner | Admin |
|---|---|---|
| Browse shops and live stock | Update stock with quick buttons (+10, +50, Full) | Approve new shops |
| See queue level and now-serving number | Set queue level (low / medium / high) | Review complaints, change status |
| Take a digital token, see people ahead and wait time | Call next token, start a new day | Manage users in Django admin |
| "Alert me" when an out-of-stock item returns | Dashboard tiles: waiting, served, low items | |
| Phone vibrates and slip glows when it is your turn | Alerts sent automatically when stock goes from 0 to available | |
| File a complaint about a shop | | |

**Platform:** Tamil and English UI, installable PWA (Android and iPhone), dark mode, live refresh every 8 seconds, JWT login with role-based access.

## Screenshots

> Add your screenshots to `docs/screenshots/` with these names.

| Card holder | Token and queue | Owner dashboard | Stock register |
|---|---|---|---|
| ![Home](docs/screenshots/home.png) | ![Token](docs/screenshots/token.png) | ![Owner](docs/screenshots/owner.png) | ![Stock](docs/screenshots/stock.png) |

## How it works

```mermaid
flowchart LR
  subgraph Client["React PWA (Netlify)"]
    UI["Card holder and owner screens"]
    SW["Service worker"]
  end
  subgraph Server["Django REST API (Render)"]
    API["DRF views and permissions"]
    N["notifications.py"]
  end
  UI -- "JWT over HTTPS, refresh every 8s" --> API
  API --> DB[("PostgreSQL")]
  API --> N
  N -- "stock goes 0 to available" --> SMS["Twilio SMS"]
  Admin["Django admin"] --> DB
```

**Stock alert flow**

```mermaid
sequenceDiagram
  actor CH as Card holder
  actor OW as Shop owner
  participant API as Django API
  participant SMS as Twilio
  CH->>API: POST /shops/1/alerts/ (item: wheat)
  OW->>API: PATCH /shops/1/stock/wheat/ (quantity: 150)
  API->>API: was empty and now available?
  API->>SMS: SMS to every subscriber
  API-->>OW: notified: 1
  CH->>API: next poll shows wheat in stock
```

## Tech stack

| Layer | Tools |
|---|---|
| Backend | Python, Django 5, Django REST Framework, SimpleJWT, django-cors-headers |
| Database | SQLite (local), PostgreSQL (production) via `dj-database-url` |
| Frontend | React 18, Vite, react-i18next, plain `fetch` API layer with token refresh |
| PWA | Web app manifest, service worker, install banner |
| Alerts | Twilio SMS (logs to console when no keys are set) |
| Testing | Django `APITestCase`, Vitest + jsdom |
| Hosting | Render (API + Postgres), Netlify (frontend), WhiteNoise + Gunicorn |

## Design decisions

- **Race-safe tokens.** Token numbers are issued with an atomic `F()` update inside a transaction, so two people tapping "Get token" at the same moment never get the same number.
- **Role-based permissions.** Owners can only change their own shop, card holders cannot touch stock, and both rules are covered by tests.
- **Admin approval.** New owner shops stay hidden until an admin approves them.
- **One-shot alerts.** "Alert me" subscriptions are deleted once the SMS is sent, so nobody gets repeated messages.
- **Polling over WebSockets.** A queue board changes every few minutes, so an 8-second poll gives a live feel with far less infrastructure. WebSockets are on the roadmap.
- **Privacy by design.** The app stores no ration card numbers, only a username and an optional phone number for alerts.
- **Graceful fallbacks.** Without Twilio keys, alerts are logged so the whole project runs with zero paid accounts.

## Data model

```mermaid
erDiagram
  USER ||--o| SHOP : owns
  SHOP ||--|| SHOPQUEUE : has
  SHOP ||--o{ STOCKITEM : stocks
  SHOP ||--o{ TOKEN : issues
  USER ||--o{ TOKEN : takes
  USER ||--o{ ALERTSUBSCRIPTION : subscribes
  SHOP ||--o{ ALERTSUBSCRIPTION : "alerts for"
  USER ||--o{ COMPLAINT : files
  SHOP ||--o{ COMPLAINT : receives
```

## API

Base path `/api/`. Items: `rice`, `sugar`, `wheat`, `dal`, `oil`.

| Method | Endpoint | Who | Purpose |
|---|---|---|---|
| POST | `auth/register/` | anyone | Register as card holder or owner (owners also send shop details) |
| POST | `auth/token/` | anyone | Log in, returns access and refresh JWT |
| GET | `me/` | logged in | Current user, role and shop |
| GET | `shops/?area=` | anyone | Approved shops with queue and stock |
| PATCH | `shops/<id>/stock/<item>/` | owner | Update quantity, alerts subscribers on 0 to available |
| PATCH | `shops/<id>/queue/` | owner | Set queue level |
| POST | `shops/<id>/queue/call-next/` | owner | Advance now-serving |
| POST | `shops/<id>/queue/reset/` | owner | Start a new day |
| POST | `shops/<id>/token/` | card holder | Take a token (idempotent while active) |
| POST | `shops/<id>/alerts/` | card holder | Toggle "alert me" for an item |
| GET | `me/tokens/`, `me/alerts/` | logged in | My tokens and alerts |
| GET, POST | `complaints/` | logged in | File and list complaints, scoped by role |

## Run locally

**Backend** (PowerShell on Windows; on Mac or Linux use `source venv/bin/activate`)

```powershell
cd backend
python -m venv venv
venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python manage.py runserver
```

**Frontend** (second terminal)

```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

Open <http://localhost:5173>. Demo logins use password `demo1234`: `owner1` (shop owner) and `demo_user` (card holder). Guests can browse without logging in. Create an admin with `python manage.py createsuperuser`.

**Try it end to end:** log in as `demo_user` and tap "Alert me" on wheat. In a private window log in as `owner1` and record 150 for wheat. The owner sees "Alert sent to 1 card holders", and the API console prints the SMS.

## Tests

```powershell
cd backend ; python manage.py test     # 8 tests: roles, tokens, alerts, approval, /me
cd frontend ; npm test                 # 3 tests: guest view, token holder, owner dashboard
```

## Deployment

| Part | Where | Settings |
|---|---|---|
| API | Render Web Service, root `backend` | Build `bash build.sh`, start `gunicorn rationtracker.wsgi` |
| Database | Render Postgres | `DATABASE_URL` |
| Frontend | Netlify, base `frontend` | Build `npm run build`, publish `dist`, `VITE_API_URL=https://YOUR-API.onrender.com/api` |

Backend environment variables: `SECRET_KEY`, `DEBUG=0`, `DATABASE_URL`, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, and optionally `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`.

> Free Render services sleep after 15 minutes of inactivity, so the first request can take about a minute.

## Roadmap

- [ ] Show shop complaints inside the owner dashboard and complaint status to card holders
- [ ] Celery + Redis so alerts send in the background, plus WhatsApp Cloud API
- [ ] WebSockets for instant queue updates
- [ ] Docker, GitHub Actions CI, OpenAPI docs with drf-spectacular
- [ ] Pilot with a real ration shop and record feedback below

## Pilot feedback

*To be added after testing with a real shop owner and card holders in Chennai.*

## Author

**Keerthana V**, final-year B.E. CSE student, full-stack developer (Python, Django, React).
[Portfolio](https://keerthanavportfolio.netlify.app) · [GitHub](https://github.com/KeerthanaV23)
