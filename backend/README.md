# TranspoLink API

FastAPI and PostgreSQL. Setup steps are in the [main README](../README.md#-run-locally).

## Settings

Set these in `backend/.env` or as environment variables.

| Name | Meaning |
|---|---|
| `DATABASE_URL` | `postgresql+psycopg://user:password@host:5432/transpolink` |
| `JWT_SECRET` | Signs sign-in tokens. At least 32 characters |
| `JWT_EXPIRE_DAYS` | How long a sign-in lasts. Default: 7 |
| `FRONTEND_ORIGINS` | Websites that may call the API, separated by commas |

If your password contains symbols such as `@` or `/`, URL-encode them (`@` becomes `%40`).

## Code

| File | Contents |
|---|---|
| `app/models.py` | Tables, indexes and database rules |
| `app/schemas.py` | What each request may contain and what is returned |
| `app/security.py` | Passwords, tokens and the limit on wrong passwords |
| `app/services.py` | Rules shared by trucks, goods and bookings |
| `app/routers/` | The endpoints |

After changing `models.py`, create a migration with `alembic revision --autogenerate -m "What changed"`, read it, then run
`alembic upgrade head`.

## Booking rules

- Businesses book trucks and drivers book goods. The request always goes to the owner of the listing.
- Accepting a request books the listing and rejects the other requests for it. PostgreSQL also refuses a second accepted
  booking for the same truck or goods.
- The sender can cancel a pending request. After it is accepted, either person can cancel, which reopens the listing.
- A listing with an active booking cannot be deleted. Deleted listings are hidden but kept for past bookings.

## Tests

Tests need their own database, because they empty its tables. The name must end in `_test`.

```bash
createdb -U postgres transpolink_test
pip install -r requirements-dev.txt
set TEST_DATABASE_URL=postgresql+psycopg://postgres:your-password@localhost:5432/transpolink_test
pytest
```

In PowerShell use `$env:TEST_DATABASE_URL = "..."`, and on macOS or Linux use `export`.

## Going live

To use Vercel and Neon, follow the [hosting guide](../docs/DEPLOY.md). On another host:

- Run `alembic upgrade head` before starting a new version.
- Behind a proxy, start Uvicorn with `--proxy-headers`, and set `--forwarded-allow-ips` to the proxy's address, so that the
  wrong-password limit sees each visitor's own address.
- The wrong-password limit is counted separately by each server process.
