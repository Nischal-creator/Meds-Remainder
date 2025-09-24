# Meds Remainder (CS50 Final Project)

#### Video Demo: <add your YouTube link here>
#### Description

Meds Remainder is a full‑stack web app that helps users track daily medications, receive timely reminders with audio alerts, and view concise information about each medicine. It combines a React frontend, an Express/Node backend, and PostgreSQL for persistence. Real‑time notifications, a stacked reminder UI, and RxNav/OpenFDA integrations make it practical and informative.

## Features

- **Dashboard Overview**: live clock, daily overview, animated welcome, and progress charts.
- **Medicine Management**: add/edit/delete medicines with dosage and time; persistent storage.
- **Autosuggest Search (optimized)**: debounced input, result caching, clean dropdown using RxNav Approximate Term API.
- **Details on Click**: clicking a medicine opens a modal with a brief “Use of medicine” and “Side effects” summary (first 2–3 sentences) from OpenFDA; falls back to RxCUI lookup if missing.
- **Smart Notifications (stacked)**: due medicines appear as stacked notifications and stay until marked Taken; re‑alerts every 3 minutes if ignored; plays `medalert.mp3` whenever a new notice appears.
- **History with Clear**: local history of actions (add/edit/delete/taken) with a one‑click Clear History button and toast feedback.
- **Authentication**: register/login with bcrypt‑hashed passwords.

## Tech Stack

- Frontend: React 19, React Router, react‑minimal‑pie‑chart, CSS.
- Backend: Node.js + Express 5.
- Database: PostgreSQL (via `pg`).
- Auth/Security: bcrypt, CORS, dotenv.
- External APIs: RxNav (RxNorm) and OpenFDA (no API keys required for low‑volume usage).

## Project Structure

```
personal-medic/
├── public/
├── src/
│   ├── audio/medalert.mp3
│   ├── components/
│   │   ├── App.jsx, home.jsx, medicines.jsx, history.jsx, sidebar.jsx, login.jsx, regform.jsx, toast.jsx
│   ├── server.js           # Express + PostgreSQL API
│   ├── index.js
│   └── styles (co‑located *.css)
├── package.json
└── README.md
```

## Setup and Running

### Prerequisites
- Node.js 18+
- PostgreSQL 13+

### Install dependencies
```bash
npm install
```

### Configure environment
Create `.env` in the project root:
```env
DB_USER=your_username
DB_HOST=localhost
DB_NAME=medic_care
DB_PASSWORD=your_password
DB_PORT=5432
```

Frontend environment (optional):
```env
# Base URL for the backend API used by the React app
REACT_APP_API_BASE=http://localhost:5050
```

Create a database (example):
```sql
CREATE DATABASE medic_care;
-- You need a table `medic_data` with columns used by the app
-- Minimal schema to get started:
CREATE TABLE IF NOT EXISTS medic_data (
  id SERIAL PRIMARY KEY,
  full_name TEXT UNIQUE,
  password_hashed TEXT,
  profile_pic TEXT,
  medicine_name TEXT,
  dosages TEXT,
  time_take TEXT
);
```

### Run servers
```bash
# Terminal 1 (Backend)
node src/server.js
# → http://localhost:5050

# Terminal 2 (Frontend)
npm start
# → http://localhost:3001
```

## API (Backend)

- `POST /api/register` { full_name, password, profile_pic? }
- `POST /api/login` { full_name, password }
- `GET /api/get-medicines?full_name=NAME`
- `POST /api/add-medicine` { full_name, medicine_name, dosages, time_take }
- `POST /api/edit-medicine` { full_name, index, medicine_name, dosages, time_take }
- `POST /api/delete-medicine` { full_name, index }

Notes:
- Medicines are currently stored as comma‑separated strings (`medicine_name`, `dosages`, `time_take`) per user for simplicity.
- The frontend also keeps a local history (`localStorage`) for immediate UX.

## Design Decisions and Tradeoffs

- **Notifications**: stacked, persistent until user action; 3‑minute re‑alert to reduce misses. Avoids dismissing automatically.
- **Audio**: `medalert.mp3` plays on each new notification and during re‑alerts; respects browser autoplay constraints (user gesture may be required initially).
- **Autosuggest**: debounced (300ms) and cached to minimize API calls; single RxNav endpoint used to avoid multi‑fetch fan‑out.
- **Details Modal**: resolves missing RxCUI via RxNav approximate search to keep UX consistent even when backend has no RxCUI stored.
- **Data Model**: denormalized comma‑separated storage to keep the CS50 scope manageable. A future iteration should normalize into `users`, `medicines`, `doses` tables.

## How to Use

1. Register or login.
2. Add medicines (name, dosage, time). Autosuggest speeds up name entry.
3. At the scheduled time, a notification appears and audio plays.
4. Click “Taken” to clear that reminder and update progress.
5. Click a medicine name to view usage and side‑effects summary (plus FDA link).
6. Use the History tab to review actions; Clear History removes all local entries and shows a toast.

## Testing and Troubleshooting

- If the React dev server says “port 3001 in use,” stop the other instance or change the port.
- If audio doesn’t play, interact with the page once (browser autoplay policy) and ensure your system volume is up.
- Ensure PostgreSQL is running and `.env` credentials match.

## Acknowledgements

- RxNav (U.S. National Library of Medicine) for RxNorm APIs.
- OpenFDA for drug label data.
- CS50 staff and community.

## Future Work

- Normalize database schema and add per‑medicine records.
- Add per‑dose schedules and adherence analytics.
- Push notifications (service workers) and email/SMS reminders.
- Multi‑user roles and sharing with caregivers.

## AI used

-Cursor( For bugs solving and formatting)
