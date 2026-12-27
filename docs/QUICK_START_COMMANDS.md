# Quick start commands

Use these after finishing the [complete setup guide](COMPLETE_SETUP_GUIDE.md). Commands are for Windows.

## Start

```bash
# Terminal 1: backend
cd backend
.venv\Scripts\activate
uvicorn app.main:app --reload --port 5000

# Terminal 2: frontend
cd frontend
npm start
```

Stop either one with `Ctrl+C`.

## After pulling new code

```bash
# In backend, with the virtual environment active
pip install -r requirements.txt
alembic upgrade head

# In frontend
npm install
```

## Database

| Task | Command (in `backend`) |
|---|---|
| Create or update the tables | `alembic upgrade head` |
| Show the current version | `alembic current` |
| Create a migration after changing `models.py` | `alembic revision --autogenerate -m "What changed"` |
| Open the database | `psql -U postgres transpolink` |

## Test and build

| Task | Command |
|---|---|
| Backend tests | See [backend tests](../backend/README.md#tests) |
| Production build of the frontend | `npm run build` in `frontend` |
