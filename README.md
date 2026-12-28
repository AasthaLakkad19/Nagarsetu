# NagarSetu: Smart Public Issue Management System
*Connecting Citizens. Improving Communities.*

A MERN-stack civic grievance platform: citizens report issues, municipal departments resolve them, and administrators manage everything. Demo data is set in Rajkot, Gujarat (fictional people and complaints).

**Stack:** React + Vite + Tailwind + Recharts + React Leaflet, Express, MongoDB (Mongoose), JWT (httpOnly cookie), bcrypt, Multer, Zod, Helmet, Jest + Supertest.

## Honest status
- **Verified by running it:** backend startup, Atlas connection, seed, login, role protection, public stats, admin dashboard API.
- **Written and syntax-checked but not run by me:** the entire React frontend, the Jest database tests (`flow.test.js`, `auth.test.js`). The pure unit tests (`unit.test.js`, 12 checks) were run and pass.
- Please do the manual test below and report any error; treat the frontend as "needs your first run".

## Step 1: Install prerequisites
Node.js LTS (https://nodejs.org), npm (comes with Node), VS Code, and MongoDB: either MongoDB Community Server (https://www.mongodb.com/try/download/community) or a free MongoDB Atlas cluster.

## Step 2: Extract and open
Extract the ZIP, then in VS Code use File > Open Folder and choose the `NagarSetu` folder. Open a terminal with Terminal > New Terminal.

## Step 3: Backend dependencies
```
cd server
npm install
```
## Step 4: Environment variables
Windows: `copy .env.example .env`   macOS/Linux: `cp .env.example .env`
Edit `server/.env`:
- `JWT_SECRET`: replace with a long random string (required).
- `MONGO_URI`: local `mongodb://127.0.0.1:27017/nagarsetu`, or your Atlas string (`mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/nagarsetu?retryWrites=true&w=majority`).
- `CLIENT_URL` stays `http://localhost:5173`. `MAX_FILE_SIZE_MB` sets the upload limit.
- Email (for verification and password reset): see "Email verification" below. You can leave `SMTP_HOST` blank while developing.

## Email verification (how new accounts are activated)
New citizens must click a link emailed to them before they can log in. Demo accounts from the seed are already verified.
- **Development, no SMTP:** leave `SMTP_HOST` empty. The email is printed in the **backend terminal** as `[DEV EMAIL ...]` with the verification link. Copy that link into your browser.
- **Real emails with Gmail:** turn on 2-Step Verification for your Google account, create an App Password (Google Account > Security > App passwords), then set in `server/.env`: `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USER=youraddress@gmail.com`, `SMTP_PASS=<the 16-character app password>`, `MAIL_FROM=NagarSetu <youraddress@gmail.com>`. Restart the server. Other providers (Brevo, Mailtrap, Outlook) work the same way with their SMTP details.
- Links expire after 24 hours; the login page offers "Resend verification email" (one email per minute per account). The same mailer sends password-reset links.
- Officers and admins created by an admin are active immediately. Users who registered before this feature are treated as verified.

## Step 5: MongoDB
- **Local:** install MongoDB Community Server with "Install as a Service" ticked; it starts automatically on Windows (check the Services app for "MongoDB").
- **Atlas:** create an M0 free cluster, add a database user (letters and digits in the password), allow your IP under Network Access, then copy the connection string into `MONGO_URI`.

## Step 6: Seed demo data
```
npm run seed
```
Safe to repeat: records are updated, not duplicated. Expected output: `Seeded: 14 users, 10 departments, 15 categories, 30 complaints.`

## Step 7: Start the backend
```
npm run dev
```
Expect `MongoDB connected` and `API running on http://localhost:5000`. Check http://localhost:5000/api/health.

## Step 8: Start the frontend (second terminal)
```
cd client
npm install
npm run dev
```
Open **http://localhost:5173**. The dev server proxies `/api` and `/uploads` to port 5000, so no CORS setup is needed.

## Demo accounts
| Role | Email | Password |
|---|---|---|
| Administrator | admin@nagsetu.demo | Admin@123 |
| Citizen | citizen@nagsetu.demo | Citizen@123 |
| Officer (Roads) | officer@nagsetu.demo | Officer@123 |

Other seeded users: `citizen2..5@nagsetu.demo` (Citizen@123) and `officer2..8@nagsetu.demo` (Officer@123, one per department in order).

## Manual test guide
1. **Public:** home page stats, Public Complaints filters, Track `NS-2026-000001`, Contact form, Register a new citizen (then open the verification link from your email or the backend terminal, and log in), Forgot password.
2. **Citizen:** log in, Report New Issue (all 4 steps, pin on the map, add a JPG/PNG), then open My Complaints, the detail page, comments, notifications, saved issues (use "Save / unsave" on a Track page), profile, settings.
3. **Admin:** Complaints > open the new complaint > assign an officer from its department (Roads for potholes); also try Map, Citizens (suspend/activate), Officers (add), Departments, Categories, Reports (generate, download CSV, print), Feedback, Announcements, Activity Logs, Settings.
4. **Officer:** log in as officer@nagsetu.demo, open the assignment, Accept, then Resolve (a description and a photo are required).
5. **Citizen again:** read the notifications, rate the resolution, try Reopen.
6. **Access control:** while logged in as citizen, open `/admin` (you should see the 403 page).

## Automated tests
```
cd server
npm test
```
`unit.test.js` needs nothing. `flow.test.js` and `auth.test.js` need MongoDB running; they use throwaway databases (`nagarsetu_flow_test`, `nagarsetu_test`, override with `MONGO_URI_TEST` - the name must end in `_test` for the flow test). They cover registration, login, role protection, complaint submission, ID generation, department routing, assignment, status workflow and history, notifications, tracking privacy, feedback, dashboard numbers, filters, CSV export and unauthorised access.

## Common errors
- **`nodemon` is not recognized:** run `npm install` inside `server`.
- **MongoDB connection error / ECONNREFUSED:** MongoDB is not running or `MONGO_URI` is wrong. Atlas: check Network Access (your IP).
- **`bad auth : Authentication failed`:** wrong Atlas username/password; remove `<` `>`, avoid special characters in the password.
- **EADDRINUSE (port in use):** another server holds the port. Windows: `netstat -ano | findstr :5000` then `taskkill /PID <pid> /F`, or change `PORT`.
- **JWT_SECRET missing / "Invalid or expired session":** create `server/.env`; log in again after changing the secret.
- **"Route not found" on an /api URL:** an old server is still running; stop it and restart from this folder.
- **Frontend shows "Could not reach the server":** start the backend first; the client expects it on port 5000.
- **CORS error:** use http://localhost:5173 (not 127.0.0.1) or set `CLIENT_URL` to the exact address you use.
- **Image upload errors:** only JPG, PNG or WEBP, up to 5 files, each within `MAX_FILE_SIZE_MB`.
- **Empty pages / no records:** run `npm run seed` against the same database your `.env` points to.
- **`Cannot find module` / missing packages:** run `npm install` in both `server` and `client`.

## Known limitations
Email needs SMTP settings (without them links print in the backend console); notifications refresh by polling every 30 seconds instead of Socket.IO; no dark mode, breadcrumbs or privacy settings page; admin view of per-officer performance is not built; platform name/contact settings are stored but not yet shown on the public site; images are stored on local disk (use cloud storage for production); frontend and DB-backed tests have not been executed in the build environment.

## Documentation
`docs/DATABASE.md`, `docs/API_DOCUMENTATION.md`, `docs/PROJECT_ARCHITECTURE.md`.
