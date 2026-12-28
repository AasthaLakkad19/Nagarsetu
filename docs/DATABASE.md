# NagarSetu Database (MongoDB + Mongoose)

All models live in `server/models/`. Every model has timestamps (`createdAt`/`updatedAt`, or `createdAt` only for append-only records). Relations use ObjectId references.

| Collection | Key fields | Indexes / constraints |
|---|---|---|
| **users** | fullName, email, phone, passwordHash (never returned), role (citizen/officer/admin), profileImage, city, area, departmentId (officers), isActive, notificationPreferences, emailVerified, verifyTokenHash + verifyTokenExpires (hidden), resetTokenHash + resetTokenExpires (hidden) | unique `email`, index `role` |
| **departments** | name, description, departmentCode, categories[], contactEmail, contactPhone, isActive | unique `name`, unique `departmentCode` |
| **categories** | name, description, subcategories[], departmentId, defaultPriority, isActive | unique `name`, index `departmentId` |
| **complaints** | complaintId (NS-YYYY-NNNNNN), citizenId, title, description, categoryId, subcategory, departmentId, assignedOfficerId, priority, status, location{state, city, area, street, landmark, postalCode, latitude, longitude}, images[], resolutionDescription, resolutionImages[], deadline, submittedAt, resolvedAt | unique `complaintId`; indexes on citizenId, departmentId, assignedOfficerId, priority, status; text index on title + description |
| **complaint histories** | complaintId, previousStatus, newStatus, changedBy, remarks, images[] | index `complaintId` |
| **comments** | complaintId, userId, message, visibility (public/internal) | index `complaintId` |
| **notifications** | userId, title, message, type, relatedComplaintId, isRead | index `userId` |
| **feedbacks** | complaintId, citizenId, rating (1-5), comment | unique `complaintId` (one review per complaint) |
| **savedissues** | citizenId, complaintId | unique compound (citizenId, complaintId) |
| **contactmessages** | name, email, subject, message, status (new/read/replied) | none |
| **activitylogs** | userId, action, description, entityType, entityId | index `userId` |
| **counters** | _id (`complaint-YYYY`), seq | used to generate complaint IDs atomically |
| **settings** | _id `global`, platformName, contactEmail, contactPhone, resolutionHours{Low, Medium, High, Critical} | single document |

## Relationships
```
User(citizen) 1---* Complaint *---1 Category *---1 Department 1---* User(officer)
Complaint 1---* ComplaintHistory | Comment | Notification(related) ; Complaint 1---0..1 Feedback
Complaint *---0..1 User(assigned officer, same department)
```

## Status workflow (enforced in `server/config/constants.js`)
Submitted > Under Review / Assigned / Rejected; Under Review > Assigned / On Hold / Rejected; Assigned > In Progress / Under Review / On Hold / Rejected; In Progress > Resolved / On Hold; On Hold > In Progress / Under Review / Rejected; Resolved > Reopened (within 14 days); Reopened > Assigned / In Progress / Under Review; Rejected is final.

## Seed data (`npm run seed`)
1 admin, 5 citizens, 8 officers, 10 departments, 15 categories, 30 complaints (Rajkot areas) with history, 20 notifications, up to 10 feedback records, 10 activity logs. The seed upserts by email, department code, category name and complaint ID, so running it again does not create duplicates.
