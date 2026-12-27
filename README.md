<div align="center">

<img src="docs/images/banner.jpg" alt="TranspoLink Bharat: find trucks going your way" width="100%">

<br><br>

<img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React">
<img src="https://img.shields.io/badge/Tailwind_CSS-0EA5E9?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS">
<img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI">
<img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL">
<img src="https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python">

<h3>A logistics platform that connects businesses moving goods with truck drivers across India</h3>

[**Screenshots**](#-screenshots) &nbsp;•&nbsp; [**Features**](#-features) &nbsp;•&nbsp; [**How it works**](#-how-it-works) &nbsp;•&nbsp; [**Run locally**](#-run-locally) &nbsp;•&nbsp; [**Docs**](#-documentation)

</div>

<br>

## 📸 Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/images/trucks.jpg" alt="Available trucks with routes, capacity and price per kilometre"></td>
    <td width="50%"><img src="docs/images/bookings.jpg" alt="Accepted bookings with contact details"></td>
  </tr>
  <tr>
    <td align="center"><b>Find a truck</b><br>Compare routes, capacity and price per km</td>
    <td align="center"><b>Manage bookings</b><br>Follow each trip from request to completion</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/goods-hindi.jpg" alt="Available goods page in Hindi"></td>
    <td width="50%"><img src="docs/images/home.jpg" alt="Home page with search by city and date"></td>
  </tr>
  <tr>
    <td align="center"><b>हिंदी में भी</b><br>Switch to Hindi with one click</td>
    <td align="center"><b>Search from the home page</b><br>By pickup city, drop city and date</td>
  </tr>
</table>

<sub>Names, numbers and listings in the screenshots are sample data.</sub>

## ✨ Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🏢 For businesses</h3>
      <ul>
        <li>Post goods that need transport</li>
        <li>Search trucks by type, city and date</li>
        <li>Send a booking request with your price</li>
        <li>Edit or pause goods at any time before they are booked</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🚛 For drivers and owners</h3>
      <ul>
        <li>Post a truck, its route and price per km</li>
        <li>Browse goods and offer to carry them</li>
        <li>Accept or reject requests</li>
        <li>Edit or pause a truck at any time before it is booked</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🔒 Private by default</h3>
      <ul>
        <li>Phone numbers and emails need a sign-in</li>
        <li>Licence numbers are never shown to others</li>
        <li>Repeated wrong passwords are blocked</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🛡️ No double bookings</h3>
      <ul>
        <li>One accepted booking per truck or load</li>
        <li>The database enforces it, even for requests sent at the same moment</li>
        <li>Cancelling reopens the listing</li>
      </ul>
    </td>
  </tr>
</table>

## 🧭 How it works

```mermaid
flowchart LR
    A["🏢 Business<br/>posts goods"] --> C["📋 Booking<br/>request"]
    B["🚛 Driver<br/>posts a truck"] --> C
    C --> D{"Accepted?"}
    D -->|Yes| E["🛣️ Transport"] --> F["✅ Completed"]
    D -->|No| G["🔁 Find another match"]
    classDef green fill:#0F5132,stroke:#198754,color:#fff
    classDef orange fill:#FF7F50,stroke:#e0683b,color:#1b1b1b
    classDef amber fill:#FFD166,stroke:#e0b040,color:#1b1b1b
    class A,B,F green
    class C,E orange
    class D,G amber
```

## 🛠 Tech stack

| Layer | Technology |
|:--|:--|
| **Frontend** | React 18, React Router, Tailwind CSS, Framer Motion, Axios |
| **Backend** | FastAPI, SQLAlchemy, Alembic, JWT, bcrypt |
| **Database** | PostgreSQL |
| **Tests** | pytest, run against a real PostgreSQL database |

## 🚀 Run locally

> [!NOTE]
> You need Node.js, Python 3.11 or newer, and PostgreSQL. If you get stuck, see
> [Troubleshooting](docs/TROUBLESHOOTING_GUIDE.md).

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

<details>
<summary><b>🔌 API paths</b></summary>

<br>

| Path | Purpose |
|---|---|
| `GET /api/health` | Check that the server is running |
| `/api/auth` | Register, sign in, sign out and get the current user |
| `/api/users/{id}` | View, update and delete your account |
| `/api/goods` | List, view, post, update, pause and delete goods |
| `/api/trucks` | List, view, post, update, pause and delete trucks |
| `/api/bookings` | Create, list, accept, reject, cancel and complete bookings |

See the [backend README](backend/README.md) for settings, booking rules and tests.

</details>

<details>
<summary><b>📁 Project structure</b></summary>

<br>

```text
transpoLink-Bharat/
├── backend/
│   ├── app/           FastAPI app: models, rules and endpoints
│   ├── migrations/    Database migrations
│   └── tests/         Automated tests
├── frontend/
│   └── src/           React pages, components and translations
└── docs/              Guides and images
```

</details>

## 📚 Documentation

- **Put it online:** [Hosting guide](docs/DEPLOY.md)
- **Start:** [Quick start](docs/QUICK_START.md) · [Complete setup](docs/COMPLETE_SETUP_GUIDE.md) · [Troubleshooting](docs/TROUBLESHOOTING_GUIDE.md)
- **How it is built:** [Authentication](docs/AUTHENTICATION_IMPLEMENTATION.md) · [Data flow](docs/DATA_FLOW_IMPLEMENTATION.md) · [Translation](docs/TRANSLATION_GUIDE.md)
- **Indian logistics:** [Truck standards](docs/INDIAN_TRUCK_STANDARDS.md) · [Cargo categories](docs/INDIAN_CARGO_CATEGORIES.md)

Notes in `docs/archive` describe earlier versions of the project.

## 👤 Author

<table>
  <tr>
    <td align="center" width="170">
      <a href="https://github.com/ankitpandey-28"><img src="https://avatars.githubusercontent.com/u/194057963?s=200" width="100" alt="Ankit Pandey"></a><br>
      <b>Ankit Pandey</b><br>
      <a href="https://github.com/ankitpandey-28">@ankitpandey-28</a>
    </td>
    <td>
      <b>Original team</b><br>
      Ankit Pandey, Vansh Rattan, Aryan Sood and Aditya Chauhan
    </td>
  </tr>
</table>

<div align="center">
<br>
<b>If you find this project useful, consider giving it a ⭐</b>
</div>
