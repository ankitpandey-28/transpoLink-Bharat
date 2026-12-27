# Complete setup guide

## What you need

| Program | Version | Used for |
|---|---|---|
| Python | 3.11 or newer | Backend |
| PostgreSQL | 14 or newer | Database |
| Node.js | 18 or newer | Building and running the React frontend |

## 1. Create the database

In pgAdmin, right-click **Databases**, choose **Create > Database** and name it `transpolink`. Or in a terminal:

```bash
createdb -U postgres transpolink
```

## 2. Set up the backend

```bash
git clone https://github.com/ankitpandey-28/transpoLink-Bharat.git
cd transpoLink-Bharat/backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

On macOS or Linux, use `source .venv/bin/activate` and `cp .env.example .env`.

Create a secret:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Open `.env` and fill in:

```ini
DATABASE_URL=postgresql+psycopg://postgres:your-password@localhost:5432/transpolink
JWT_SECRET=the-secret-you-just-created
FRONTEND_ORIGINS=http://localhost:3000
```

Never commit `.env`. If your password contains symbols such as `@` or `/`, URL-encode them (`@` becomes `%40`).

Create the tables and start the server:

```bash
alembic upgrade head
uvicorn app.main:app --reload --port 5000
```

Check <http://localhost:5000/api/health>. It should show `"success":true`.

## 3. Set up the frontend

In a second terminal:

```bash
cd transpoLink-Bharat/frontend
npm install
npm start
```

Open <http://localhost:3000>. To use a backend at another address, create `frontend/.env`:

```ini
REACT_APP_API_URL=http://localhost:5000/api
```

Restart `npm start` after changing it.

## 4. Try it

1. Sign up as a **truck driver** and post a truck.
2. In a private window, sign up as a **business** and book that truck.
3. As the driver, open **Bookings > Received** and accept the request.
4. Mark the booking as completed. The truck becomes available again.

## Next

[Troubleshooting](TROUBLESHOOTING_GUIDE.md) · [Authentication](AUTHENTICATION_IMPLEMENTATION.md) · [Data flow](DATA_FLOW_IMPLEMENTATION.md) · [Backend README](../backend/README.md)
