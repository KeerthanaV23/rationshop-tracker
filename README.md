# Ration Shop Tracker (நியாய விலைக் கடை நிலவரம்)

One folder, two parts:

- `backend/`: Django REST API (JWT, roles, stock, queue, tokens, SMS alerts)
- `frontend/`: React PWA (Tamil / English, works on Android and iPhone)

## Run on Windows (PowerShell, one line at a time)

Terminal 1, backend:

```powershell
cd backend
python -m venv venv
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python manage.py runserver
```

Terminal 2, frontend:

```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

Open http://localhost:5173

Demo logins (password `demo1234`): `owner1` (shop owner), `demo_user` (card holder). Guests can browse without logging in.
Admin panel: `python manage.py createsuperuser`, then http://127.0.0.1:8000/admin/

Mac / Linux: replace the activate line with `source venv/bin/activate` and `copy` with `cp`.

See `backend/README.md` and `frontend/README.md` for the API table, phone testing and deployment (Render + Netlify).
