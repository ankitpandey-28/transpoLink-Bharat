<div align="center">

# 🚚 TranspoLink Bharat

**Find trucks going your way.**<br>
A logistics platform that connects businesses moving goods with truck drivers and owners across India.

![React](https://img.shields.io/badge/React_18-20232A?logo=react&logoColor=61DAFB)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-5FA04E?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)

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
| **Backend** | Node.js, Express, JWT, bcrypt |
| **Database** | MongoDB with Mongoose |

## 🚀 Run locally

You need Node.js and MongoDB, either local or on Atlas.

**1. Start the backend**

```bash
git clone https://github.com/ankitpandey-28/transpoLink-Bharat.git
cd transpoLink-Bharat/backend
npm install
cp .env.example .env
npm run dev
```

The example settings use a local MongoDB. Set your own `JWT_SECRET` in `.env`.

**2. Start the frontend** in a second terminal, from the project folder

```bash
cd frontend
npm install
npm start
```

Open <http://localhost:3000>. The frontend calls `http://localhost:5000/api` unless you set `REACT_APP_API_URL`.

<details>
<summary><b>🩹 Common problems</b></summary>

| Problem | Cause |
|---|---|
| "Invalid credentials" | A new database has no users. Sign up first |
| `ECONNREFUSED 127.0.0.1:27017` | MongoDB is not running |

</details>

## 🔌 API

| Path | Purpose |
|---|---|
| `GET /api/health` | Check that the server is running |
| `/api/auth` | Register, sign in, sign out and get the current user |
| `/api/goods` | List, view, post, update and delete goods |
| `/api/trucks` | List, view, post, update and delete trucks |
| `/api/bookings` | Create, list, accept, reject, cancel and complete bookings |

More in the [backend README](backend/README.md).

## 📁 Project structure

```text
transpoLink-Bharat/
├── frontend/   React app
├── backend/    Express API and MongoDB models
└── docs/       Guides
```

## 📚 Documentation

- **Start:** [Quick start](docs/QUICK_START.md) · [Complete setup](docs/COMPLETE_SETUP_GUIDE.md) · [Troubleshooting](docs/TROUBLESHOOTING_GUIDE.md)
- **How it is built:** [Authentication](docs/AUTHENTICATION_IMPLEMENTATION.md) · [Data flow](docs/DATA_FLOW_IMPLEMENTATION.md) · [Translation](docs/TRANSLATION_GUIDE.md)
- **Indian logistics:** [Truck standards](docs/INDIAN_TRUCK_STANDARDS.md) · [Cargo categories](docs/INDIAN_CARGO_CATEGORIES.md)
