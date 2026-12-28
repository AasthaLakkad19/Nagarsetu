# NagarSetu API
All responses: `{ success, data?, message?, pagination? }`. Auth uses an httpOnly `token` cookie (a `Bearer` header also works). List endpoints accept `page`, `limit` (max 50).

## Public
GET `/api/public/stats|departments|categories` · GET `/api/complaints/public` (q, status, categoryId, area) · GET `/api/complaints/track/:complaintId` · POST `/api/contact`

## Auth
POST `/api/auth/register|login|logout|forgot-password|reset-password` · GET `/api/auth/me`

## Citizen (role: citizen)
GET/PUT `/api/citizens/profile` (multipart, optional `profileImage`) · PUT `/api/citizens/password` · GET `/api/citizens/dashboard|complaints|saved`

## Complaints (any logged-in role, access-checked)
POST `/api/complaints` (citizen, multipart: title, description, categoryId, subcategory, state, city, area, street, landmark, postalCode, latitude, longitude, images[] up to 5) · GET `/api/complaints` (status, priority, categoryId, q, area, overdue=true, from, to, sort=newest|oldest|deadline) · GET `/:id` (Mongo id or NS-YYYY-NNNNNN) · PUT `/:id` (citizen, Submitted only) · GET `/:id/history` · POST `/:id/comments` {message, visibility} · POST `/:id/reopen` {reason} · POST `/:id/save` (toggle)

## Officer (role: officer)
GET `/api/officer/dashboard|complaints(scope=mine)|performance|profile` · PUT `/complaints/:id/accept` · PUT `/complaints/:id/reject` {reason} · PUT `/complaints/:id/status` {status: In Progress|On Hold, remarks, images[]} · POST `/complaints/:id/resolve` (multipart: resolutionDescription, images[] required)

## Admin (role: admin)
GET `/api/admin/dashboard|analytics|reports(type, from, to, format=csv)|users|activity-logs|contact-messages`
PUT `/users/:id/status` · POST `/officers` · PUT `/officers/:id` · CRUD `/departments` · GET/POST/PUT `/categories` · GET `/complaints` · PUT `/complaints/:id/assign|priority|status` · POST `/announcements`
Report types: daily, weekly, monthly, yearly, category, department, area, all, resolution, overdue.

## Notifications / Feedback
GET `/api/notifications` (unread=true) · PUT `/:id/read` · PUT `/read-all` · DELETE `/:id` · POST `/api/feedback` (citizen, resolved complaints only, once) · GET `/api/feedback`

## Status workflow
Submitted → Under Review/Assigned/Rejected · Under Review → Assigned/On Hold/Rejected · Assigned → In Progress/Under Review/On Hold/Rejected · In Progress → Resolved/On Hold · On Hold → In Progress/Under Review/Rejected · Resolved → Reopened (14 days) · Reopened → Assigned/In Progress/Under Review. Every change is stored in ComplaintHistory.

## Additional endpoints
Admin: GET `/api/admin/map` (complaints with coordinates, status filter) · GET/PUT `/api/admin/settings` · GET/PUT `/api/admin/profile` · PUT `/api/admin/password` · PUT `/api/admin/contact-messages/:id` {status}
Officer: GET/PUT `/api/officer/profile` · PUT `/api/officer/password`
Public: GET `/api/health`

## Error format
`{ "success": false, "message": "...", "errors": [{ "field": "...", "message": "..." }] }` with status 400 (validation), 401 (not logged in), 403 (wrong role or not your complaint), 404, 409 (duplicate), 429 (rate limit), 500 (generic message, details only in the server log).

## Email verification
POST `/api/auth/register` creates an unverified citizen and emails a link (`CLIENT_URL/verify-email?token=...`, valid 24 h). Login returns 403 with `code: "EMAIL_NOT_VERIFIED"` until verified.
POST `/api/auth/verify-email` {token} (single use) · POST `/api/auth/resend-verification` {email} (generic reply, max one email per minute per account). Completing a password reset also marks the email verified.
