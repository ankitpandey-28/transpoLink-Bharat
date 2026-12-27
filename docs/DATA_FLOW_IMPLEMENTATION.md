# Data flow

```mermaid
flowchart LR
    A["React page"] --> B["utils/api.js<br/>adds the token"]
    B --> C["FastAPI router<br/>checks the request"]
    C --> D["SQLAlchemy models"]
    D --> E[("PostgreSQL")]
```

## Tables

```mermaid
erDiagram
    users ||--o{ trucks : posts
    users ||--o{ goods : posts
    users ||--o{ bookings : "sends and receives"
    trucks |o--o{ bookings : "is booked in"
    goods |o--o{ bookings : "is booked in"
```

They are defined in `backend/app/models.py`. Python uses names such as `price_per_km`; the API uses `pricePerKm`, and ids are sent
as `_id`. `backend/app/schemas.py` converts between them.

## Posting a truck or goods

1. The page sends the form to `POST /trucks` or `POST /goods`.
2. The backend checks every field and the user's type. Fields such as `status` and `isVerified` are ignored.
3. The listing is saved with the signed-in user as its owner.

## Browsing

`GET /trucks` and `GET /goods` return open listings. Phone numbers and emails are included only for signed-in users. The pages
download the listings and apply their filters in the browser.

## Booking

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> accepted: owner accepts
    pending --> rejected: owner rejects
    pending --> cancelled: sender cancels
    accepted --> completed: either person
    accepted --> cancelled: either person
```

| Change | Truck becomes | Goods become |
|---|---|---|
| Accepted | `booked` | `assigned` |
| Completed | `available` | `delivered` |
| Cancelled after being accepted | `available` | `posted` |

Accepting one request rejects the others for the same listing. The rows are locked while a booking changes, so two people cannot
book the same truck at the same moment.
