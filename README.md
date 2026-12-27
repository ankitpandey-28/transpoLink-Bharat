<div align="center">

# 🚚 TranspoLink Bharat

**Find trucks going your way.**<br>
A logistics platform that connects businesses moving goods with truck drivers and owners across India.

![React](https://img.shields.io/badge/React_18-20232A?logo=react&logoColor=61DAFB)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)

[Features](#-features) · [Run locally](#-run-locally) · [API](#-api) · [Documentation](#-documentation)

<img src="docs/images/home.png" alt="TranspoLink Bharat home page with truck search" width="90%">

</div>

## ✨ Features

| 🏢 For businesses | 🚛 For drivers and owners |
|---|---|
| Post goods that need transport | Post a truck and its route |
| Search available trucks | Browse available goods |
| Send booking requests | Accept or reject bookings |

Both sides also get:

- 🔐 **Accounts:** sign-up and sign-in with JWT
- 📋 **My listings and bookings:** follow a booking from request to completion
- 🌐 **English and Hindi:** switch the language at any time

## 🧭 How it works

```mermaid
flowchart LR
    A["🏢 Business<br/>posts goods"] --> C["📋 Booking request"]
    B["🚛 Driver<br/>posts a truck"] --> C
    C --> D{"Accepted?"}
    D -->|Yes| E["✅ Transport and complete"]
    D -->|No| F["🔁 Find another match"]
```

## 🛠 Tech stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, React Router, Tailwind CSS, Framer Motion, Axios |
| **Backend** | FastAPI, SQLAlchemy, Alembic, JWT, bcrypt |
| **Database** | PostgreSQL |

## 🚀 Run locally

You need Node.js, Python 3.11 or newer, and PostgreSQL.

**1. Create a database** named `transpolink`, in pgAdmin or with:

```bash
createdb -U postgres transpolink
```

**2. Start the backend**

```bash
git clone https://github.com/ankitpandey-28/transpoLink-Bharat.git
cd transpoLink-Bharat/backend
python -m venv .venv
.venv\Scripts\activate          # macOS or Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env          # macOS or Linux: cp .env.example .env
```

Set your PostgreSQL password and a `JWT_SECRET` in `.env`, then run:

```bash
alembic upgrade head
uvicorn app.main:app --reload --port 5000
```

**3. Start the frontend** in a second terminal

```bash
cd transpoLink-Bharat/frontend
npm install
npm start
```

Open <http://localhost:3000>. The API has interactive documentation at <http://localhost:5000/api/docs>.

## 🔌 API

| Path | Purpose |
|---|---|
| `GET /api/health` | Check that the server is running |
| `/api/auth` | Register, sign in, sign out and get the current user |
| `/api/users/{id}` | View, update and delete your account |
| `/api/goods` | List, view, post, update and delete goods |
| `/api/trucks` | List, view, post, update and delete trucks |
| `/api/bookings` | Create, list, accept, reject, cancel and complete bookings |

Phone numbers and emails are only sent to signed-in users. More in the [backend README](backend/README.md).

## 📁 Project structure

```text
transpoLink-Bharat/
├── backend/    FastAPI app, database migrations and tests
├── frontend/   React app
└── docs/       Guides
```

## 📚 Documentation

Notes in `docs/archive` describe earlier versions of the project.

- **Start:** [Quick start](docs/QUICK_START.md) · [Complete setup](docs/COMPLETE_SETUP_GUIDE.md) · [Troubleshooting](docs/TROUBLESHOOTING_GUIDE.md)
- **How it is built:** [Authentication](docs/AUTHENTICATION_IMPLEMENTATION.md) · [Data flow](docs/DATA_FLOW_IMPLEMENTATION.md) · [Translation](docs/TRANSLATION_GUIDE.md)
- **Indian logistics:** [Truck standards](docs/INDIAN_TRUCK_STANDARDS.md) · [Cargo categories](docs/INDIAN_CARGO_CATEGORIES.md)

## 👤 Author

**Ankit Pandey** · [@ankitpandey-28](https://github.com/ankitpandey-28)

**Original team:** Ankit Pandey, Vansh Rattan, Aryan Sood and Aditya Chauhan
