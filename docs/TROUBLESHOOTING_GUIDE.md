# Troubleshooting

## Backend

| Problem | Solution |
|---|---|
| `database_url` or `jwt_secret`: Field required | Create `backend/.env` from `.env.example` |
| `jwt_secret`: at least 32 characters | Use a longer secret; `.env.example` shows how to create one |
| Password authentication failed | Correct the password in `DATABASE_URL`. URL-encode symbols (`@` becomes `%40`) |
| Database "transpolink" does not exist | Create it in pgAdmin or with `createdb -U postgres transpolink` |
| Connection refused on port 5432 | Start the PostgreSQL service |
| Relation "users" does not exist | Run `alembic upgrade head` |
| Port 5000 is in use | Use another `--port`, and set `REACT_APP_API_URL` to match |
| `uvicorn` or `alembic` is not recognised | Activate the virtual environment: `.venv\Scripts\activate` |

## Website

| Problem | Solution |
|---|---|
| Network error | Open <http://localhost:5000/api/health>. If it works, add the website's address to `FRONTEND_ORIGINS` and restart the backend |
| Too many attempts | Wait 15 minutes, or restart a local backend |
| Only truck drivers can post trucks | You are signed in as a business. Use a driver account |
| Only businesses can post goods | You are signed in as a driver. Use a business account |
| A truck with this vehicle number is already listed | Delete the old listing first |
| This listing has an active booking | Complete or cancel the booking first |
| My truck is not in Available Trucks | It is booked or paused. My Listings shows all of yours |
| Sent back to the login page | Your sign-in has expired. Sign in again |

Enter locations as `City, State, Pincode`, for example `Pune, Maharashtra, 411028`.
