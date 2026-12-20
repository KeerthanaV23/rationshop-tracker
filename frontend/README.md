# Ration Shop Tracker: React frontend

Bilingual (Tamil / English) PWA for the Django backend. Card holders see live stock and queue and take a token; shop owners update stock, set the queue level and call tokens. Works on Android and iPhone from one codebase.

**Stack:** React 18, Vite, react-i18next, plain `fetch` with JWT (auto refresh), PWA (manifest + service worker), Vitest.

## Run

```bash
npm install
cp .env.example .env       # Windows: copy .env.example .env
npm run dev                # http://localhost:5173
npm test
npm run build              # outputs dist/
```

Start the Django backend first (`python manage.py runserver`, with `seed_demo` run once).
Demo logins (password `demo1234`): `owner1` (shop owner), `demo_user` (card holder). Guests can browse without logging in.

## Test on your phone

1. Phone and laptop on the same Wi-Fi.
2. Run Django with `python manage.py runserver 0.0.0.0:8000` and find your laptop IP (`ipconfig`).
3. In `.env` set `VITE_API_URL=http://<laptop-ip>:8000/api`, then `npm run dev` and open `http://<laptop-ip>:5173` on the phone.

## Install as an app

- **Android (Chrome):** menu > Install app / Add to Home screen
- **iPhone (Safari):** Share > Add to Home Screen

The installable PWA and service worker only activate on the deployed https site (not on plain http dev).

## Deploy

1. Deploy the backend on Render (see its README) and note the https URL.
2. Netlify: connect the repo, build command `npm run build`, publish directory `dist`, environment variable `VITE_API_URL=https://<your-render-app>.onrender.com/api`.
3. In Render set `CORS_ALLOWED_ORIGINS=https://<your-site>.netlify.app`.

## How it works

- `src/api.js`: one place for all API calls, JWT in localStorage, retries once after refreshing an expired token.
- Screens poll every 8 seconds, so an owner's update reaches card holders without a refresh.
- Roles come from `GET /api/me/`: owners get the owner dashboard, card holders (and guests) get the card holder view.
- New owners wait for admin approval before their shop appears.
