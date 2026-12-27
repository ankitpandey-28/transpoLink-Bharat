# Quick reference

| | Address |
|---|---|
| Website | <http://localhost:3000> |
| API | <http://localhost:5000/api> |
| API documentation | <http://localhost:5000/api/docs> |

## Who can do what

| | Visitor | Truck driver | Business |
|---|---|---|---|
| Browse trucks and goods | Yes | Yes | Yes |
| See phone numbers and emails | No | Yes | Yes |
| Post trucks | No | Yes | No |
| Post goods | No | No | Yes |
| Book trucks | No | No | Yes |
| Book goods | No | Yes | No |

## API

| Request | Purpose |
|---|---|
| `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` | Accounts |
| `GET`, `PUT`, `DELETE /users/{id}` | View a profile; change or delete your own account |
| `GET`, `POST /trucks` and `GET`, `PUT`, `DELETE /trucks/{id}` | Trucks |
| `PATCH /trucks/{id}/availability` | Pause or reopen a truck |
| `GET`, `POST /goods` and `GET`, `PUT`, `DELETE /goods/{id}` | Goods |
| `GET`, `POST /bookings`, `GET /bookings/received`, `GET /bookings/sent`, `GET /bookings/{id}` | Bookings |
| `PUT /bookings/{id}/accept`, `reject`, `cancel` or `complete` | Change a booking |

Add `?mine=true` to `GET /trucks` or `GET /goods` to list your own.

## Statuses

| | Values |
|---|---|
| Truck | `available`, `booked`, `maintenance`, `inactive` (deleted) |
| Goods | `posted`, `assigned`, `delivered`, `cancelled` (deleted) |
| Booking | `pending`, `accepted`, `rejected`, `cancelled`, `completed` |
