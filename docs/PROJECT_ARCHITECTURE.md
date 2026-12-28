# NagarSetu Architecture

```
Browser (React + Vite, port 5173)  --/api, /uploads (Vite proxy in dev)-->  Express API (port 5000)  -->  MongoDB
```

## Backend (`server/`)
- `app.js`: middleware stack (Helmet, CORS, JSON body limit, cookie parser, NoSQL-injection sanitiser, rate limiting, static `/uploads`), route mounting, central error handler. `server.js` connects to MongoDB and starts listening.
- `routes/` map URLs to controllers and apply `protect` (verify JWT cookie, load user, reject suspended accounts) and `authorize(role)`.
- `controllers/` hold request handling; `services/complaintService.js` holds shared business rules (ID generation, status transition validation, history, notifications, access checks); `services/settings.js` caches system settings.
- `validators/` and inline Zod schemas validate every body. `middleware/upload.js` + `utils/files.js` restrict uploads to JPG/PNG/WEBP, limit size and count, and check real file signatures.
- Identity always comes from the verified token. Role is never read from a request body.

## Security measures
bcrypt hashing (cost 12), JWT in an httpOnly cookie (SameSite=Lax, Secure in production), role checks on every protected route, ownership checks on complaints, rate limits on auth/contact/global API, Helmet headers, CORS limited to `CLIENT_URL`, Mongo operator stripping, hashed single-use reset tokens that expire in 30 minutes, uniform responses on forgot-password, CSV formula-injection escaping, audit log of important actions, no secrets in code.

## Frontend (`client/src/`)
`pages/` (public, auth, citizen, officer, admin), `components/` (layouts, shared UI, map picker, complaint list), `context/AuthContext` (session + role), `hooks.js` (data loading), `api.js` (axios, same-origin cookies). Role dashboards sit behind `RequireRole`; the server enforces the same rules independently.

## Known limitations
Email delivery needs SMTP settings (otherwise links print to the server console in development), notifications use polling every 30 s (no Socket.IO), no dark mode, privacy settings and breadcrumbs, image files are stored on local disk, tests need a running MongoDB.
