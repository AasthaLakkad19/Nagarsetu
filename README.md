
# NagarSetu - Smart Public Issue Management System

**Connecting Citizens. Improving Communities.**

A full-stack web platform where citizens report civic problems (potholes, garbage, water leakage, streetlights and more) and municipal departments resolve them with a transparent, trackable workflow. B.Tech CSE internship project. All demo data is fictional.

## Features

- **Public site:** live statistics, public complaint explorer, track any complaint by ID, contact form
- **Citizen:** register with email verification, report issues with map location and photos, track progress, comment, rate, reopen, notifications
- **Officer:** assigned tasks, accept/decline, update status, resolve with photo evidence, performance stats
- **Admin:** dashboard with charts, assign officers, manage users, departments and categories, complaint map, reports with CSV export, activity logs, settings

## Tech Stack

React, Vite, Tailwind CSS, Recharts, Leaflet | Node.js, Express | MongoDB Atlas, Mongoose | JWT (HTTP-only cookie), bcrypt, Zod, Helmet | Jest, Supertest

## Getting Started

Requires Node.js 18+ and a MongoDB database (Atlas free tier works).

```bash
git clone https://github.com/<your-username>/NagarSetu.git
cd NagarSetu/server
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

Edit `server/.env` and set `MONGO_URI` and `JWT_SECRET`, then:

```bash
npm run seed                # load demo data
npm run dev                 # API on http://localhost:5000
```

In a second terminal:

```bash
cd NagarSetu/client
npm install
npm run dev                 # website on http://localhost:5173
```

Without SMTP settings, email verification links are printed in the server terminal.

## Demo Accounts

| Role | Email | Password |
|---|---|---|
| Admin | admin@nagsetu.demo | Admin@123 |
| Citizen | citizen@nagsetu.demo | Citizen@123 |
| Officer | officer@nagsetu.demo | Officer@123 |

## Project Structure

```
NagarSetu/
├── client/    React frontend (pages, components)
├── server/    Express API (routes, controllers, models, seeds, tests)
└── docs/      database, API and architecture notes
```

## Tests

```bash
cd server && npm test
```

## Author

**Lakkad Aastha Vipulbhai** - B.Tech CSE, GSFC University, Vadodara
