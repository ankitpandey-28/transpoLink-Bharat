# Authentication

## How signing in works

1. The Login or Signup page sends the form to `/api/auth/login` or `/api/auth/register`.
2. The backend checks the password against its bcrypt hash and returns the account with a signed token (JWT).
3. The browser saves the token as `token` and the account as `transpolink_user` in local storage.
4. `frontend/src/utils/api.js` sends the token with every request as `Authorization: Bearer <token>`.
5. When the token expires, the API answers 401. The browser clears both items and opens the login page.

A sign-in lasts 7 days, unless `JWT_EXPIRE_DAYS` is set. Signing out makes the browser forget the token; the server does not
keep a list of cancelled tokens.

## Backend

| File | Contents |
|---|---|
| `app/security.py` | Password hashing, tokens and the limit on wrong passwords |
| `app/routers/auth.py` | Register, login, current user and logout |

An endpoint asks for a signed-in user through a parameter:

| Parameter | Result |
|---|---|
| `user: CurrentUser` | The signed-in user. Everyone else gets 401 |
| `viewer: Viewer` | The signed-in user, or `None` for a visitor |

```python
@router.get("/example")
def example(user: CurrentUser):
    if user.user_type != "truck_driver":
        raise HTTPException(403, "Only truck drivers can do this")
    return {"success": True}
```

After 10 attempts without a successful login for the same email and address, login is refused until 15 minutes have passed.

## Frontend

- `context/UserContext.js` holds the signed-in user. Use `const { user, userType, isAuthenticated } = useUser()`.
- `components/PrivateRoute.js` sends visitors to the login page and brings them back afterwards.

```jsx
<Route path="/bookings" element={<PrivateRoute><Bookings /></PrivateRoute>} />
```

These checks only decide what the page shows. The backend makes the real decision.

## User types

| `userType` | Must provide |
|---|---|
| `truck_driver` | `licenseNumber`, `vehicleType` |
| `businessman` | `companyName` |

Every account also needs a name, an email, a 10-digit phone number and a password of at least 8 characters.
