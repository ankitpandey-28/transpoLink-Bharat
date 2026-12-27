# Authentication quick reference

The full explanation is in [Authentication](AUTHENTICATION_IMPLEMENTATION.md).

| Task | How |
|---|---|
| Protect a page | Wrap it in `<PrivateRoute>` in `App.js` |
| Protect an endpoint | Add the parameter `user: CurrentUser` |
| Get the user in React | `const { user, userType, isAuthenticated } = useUser()` |
| Call the API as the user | Use the functions in `utils/api.js`; they add the token |
| Show an API error | `toast.error(getErrorMessage(error, 'Something went wrong'))` |

## Responses

```json
{ "success": true, "message": "Login successful", "data": {} }
{ "success": false, "message": "Invalid credentials" }
```

| Code | Meaning |
|---|---|
| 401 | Not signed in, or the wrong password |
| 403 | Signed in, but not allowed |
| 404 | Not found |
| 409 | Conflicts with something that exists, such as a second booking |
| 422 | A field is missing or invalid; `message` says which |
| 429 | Too many login attempts |
