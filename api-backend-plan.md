# Learnwithuncletee â€” API Backend Plan

**Version:** 1.0
**Prepared:** 03 October 2026
**Scope:** Backend API needed to power 100% of the current frontend â€” public website (11 pages) + 3 role portals (Student Ã— 5 pages, Teacher Ã— 4 pages, Admin Ã— 10 pages) + Login.
**Frontend source of truth:** `src/routes/paths.ts`, `src/routes/index.tsx`, `src/data/*`, `src/pages/**`.

> This is a build-ready plan. Every endpoint below maps to a real screen in the repo. Mock data currently in `src/data/dashboard.ts` is marked for replacement per-portal in Â§10.

---

## 1. Frontend inventory (what the API must serve)

### 1.1 Public website â€” read-mostly CMS content

| Frontend route | File | Data it needs from API (currently hardcoded) |
|---|---|---|
| `/` | `src/pages/HomePage.tsx` + `src/components/home/*` | hero slides, key stats, programmes, why-choose-us, services, facilities, student-life highlights, news (latest 3â€“6), gallery preview, testimonials |
| `/about` | `src/pages/AboutPage.tsx` | story, mission/vision, core values, leadership (`src/data/staff.ts`), stats |
| `/academics` | `src/pages/AcademicsPage.tsx` | programmes (`src/data/programmes.ts`), subjects, learning approaches, FAQs (`src/data/faqs.ts`) |
| `/admissions` | `src/pages/AdmissionsPage.tsx` | entry requirements, process steps, fee table, downloadable forms, important dates, FAQs |
| `/student-life` | `src/pages/StudentLifePage.tsx` | clubs, sports, cultural activities, boarding info |
| `/services` | `src/pages/ServicesPage.tsx` | services (`src/data/services.ts`) + detail template |
| `/news` | `src/pages/NewsPage.tsx` | articles (`src/data/news.ts`), categories, featured story, events list |
| `/gallery` | `src/pages/GalleryPage.tsx` | images (`src/data/gallery.ts`) by category |
| `/contact` | `src/pages/ContactPage.tsx` | address/phones/email/hours, department contacts, contact-form submit |
| `/login` | `src/pages/LoginPage.tsx` | auth (see Â§4); role picker: student Â· parent Â· teacher Â· admin |

### 1.2 Portals â€” transactional CRUD

| Portal | Frontend routes | Files |
|---|---|---|
| Chooser | `/dashboard` | `src/pages/dashboard/DashboardIndexPage.tsx` |
| Student (5) | `/dashboard/student`, `â€¦/fees`, `â€¦/results`, `â€¦/assignments`, `â€¦/virtual-class` | `src/pages/dashboard/student/*.tsx` |
| Teacher (4) | `/dashboard/teacher`, `â€¦/assignments`, `â€¦/results`, `â€¦/classes` | `src/pages/dashboard/teacher/*.tsx` |
| Admin (10) | `/dashboard/admin`, `â€¦/students`, `â€¦/teachers`, `â€¦/admissions`, `â€¦/fees`, `â€¦/results`, `â€¦/assignments`, `â€¦/virtual-class`, `â€¦/news`, `â€¦/settings` | `src/pages/dashboard/admin/*.tsx` |
| Alias | `/admin/student/*` â†’ 302 to `/dashboard/student` | `src/routes/index.tsx` |

Mock screens and the exact widgets they render (each becomes an endpoint in Â§7):

- **StudentDashboardPage** â€” 4 stat tiles (term average, attendance %, pending assignments, fee balance), today's timetable (time/subject/teacher/room), "up next" assignments, upcoming live classes.
- **StudentFeesPage** â€” 3 summary tiles, invoice table (invoice id, term, amount, paid, balance, status, due), Pay button, invoice download.
- **StudentResultsPage** â€” 4 tiles (average, position, subjects, attendance), subject rows (CA/30, Exam/70, Total/100, grade, remark), class-teacher + principal remarks, report-card download.
- **StudentAssignmentsPage** â€” submit form (assignment select, file upload â‰¤10 MB, note), list with statuses Pending / Submitted / Graded + score.
- **StudentVirtualClassPage** â€” live-now banner (join link), scheduled cards (topic/teacher/time/duration/status), notes download, recordings.
- **TeacherDashboardPage** â€” 4 tiles (my classes, to-grade count, class average, next live class), recent submissions table, week timetable.
- **TeacherAssignmentsPage** â€” create form (title, class, due date, instructions, attachment), assignment table (submitted x/y, status Collecting/Grading/Graded), grade-pending queue, export marks.
- **TeacherResultsPage** â€” 4 tiles, score-entry table (CA/exam/total/grade per pupil), edit, publish (draft â†’ published).
- **TeacherClassesPage** â€” assigned-classes table (pupils, subject, room, schedule, next lesson), start-live, pupil list.
- **AdminDashboardPage** â€” 4 tiles (students, staff, fees collected, pending admissions), fee-collection bars, today's agenda, latest applications.
- **AdminStudentsPage** â€” 4 tiles, searchable/filterable directory (name, ID `LWU/YYYY/NNNN`, class, guardian phone, fee state, average).
- **AdminTeachersPage** â€” 4 tiles, staff directory (role, classes, periods/week, status Active/On leave).
- **AdminAdmissionsPage** â€” 4 tiles, application queue (applicant, class sought, stage, status).
- **AdminFeesPage** â€” 4 tiles (expected/collected/outstanding/overdue>30d), transactions table (ref, pupil, amount â‚¦, method, date, status), bulk reminders, ledger export.
- **AdminResultsPage** â€” 4 tiles, broadsheet approval table (class, submitted-by, average, status).
- **AdminAssignmentsPage** â€” monitor table (title, teacherÂ·class, completion %, status), workload view.
- **AdminVirtualClassPage** â€” schedule table (topic, teacher, time Africa/Lagos, status), schedule-new.
- **AdminNewsPage** â€” compose form (title, category, message, image), published list with edit/unpublish.
- **AdminSettingsPage** â€” school profile form, session/term dates, roles & access matrix.

---

## 2. Recommended stack

| Concern | Recommendation | Why |
|---|---|---|
| Runtime | **Node.js 20 LTS + TypeScript** | Matches frontend toolchain (`tsc -b`, Node â‰¥ 20.19 in `package.json`) |
| Framework | **NestJS** (preferred) or Express + Zod | Nest gives modules/guards/validation per domain below; Express is fine for MVP |
| DB (system of record) | **PostgreSQL 15+** + Prisma ORM | Relational data (results, fees, attendance) needs joins + transactions |
| File storage | **S3-compatible** (AWS S3 / Cloudflare R2) + CDN | Assignment PDFs, report cards, gallery, service images |
| Auth | Access JWT (15 min) + rotating refresh JWT (httpOnly cookie) + Argon2id password hashing | Matches split-screen login + role picker; server enforces roles |
| Realtime (optional P2) | Socket.io or SSE for announcements/live-class status | Topbar bell + "Join now" state |
| Payments (Nigeria) | **Paystack** (primary) + Flutterwave fallback | Verifiable webhooks, bank/card/transfer, receipts |
| Virtual class | **Zoom Meeting SDK / Google Meet links** stored per lesson + recordings URLs | No need to build video infra in MVP |
| Email/SMS | Termii or Africa's Talking (SMS) + Resend/SES (email) | Fee reminders, admission offers, OTP recovery |
| Docs | OpenAPI 3.1 via `@nestjs/swagger`, served at `/api/docs` | Frontend team generates types |

---

## 3. Global API conventions

- **Base URL:** `https://blog.learnwithuncletee.org/api/v1` Â· local `http://localhost:4000/api/v1`.
- **Auth header:** `Authorization: Bearer <accessToken>`; refresh via `POST /auth/refresh` (cookie).
- **Roles:** `super_admin | admin | bursar | admissions | teacher | parent | student`. Frontend role picker is UX only â€” every route enforces server-side (see Â§6).
- **Pagination (all lists):** `?page=1&limit=20&search=&sort=&order=` â†’

```json
{ "data": [ â€¦ ], "meta": { "page": 1, "limit": 20, "total": 248, "totalPages": 13 } }
```

- **Success envelope:** `{ "data": <payload>, "message": "ok" }` (lists add `meta`).
- **Error envelope (always):**

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Due date must be in the future", "details": [{ "field": "dueDate", "issue": "must be future date" }] } }
```

- **Status codes:** `200` ok Â· `201` created Â· `204` deleted Â· `400` validation Â· `401` unauthenticated Â· `403` forbidden (wrong role/scope) Â· `404` not found Â· `409` conflict (duplicate ID/email) Â· `422` business rule (e.g. publish with missing scores) Â· `429` rate-limited.
- **IDs:** UUIDv7 primary keys externally; human codes kept as unique business keys (`studentCode: LWU/2024/0312`, `invoiceNo: F-2026-T1`, `txnRef: TXN-90412`).
- **Money:** integer **kobo** in DB (`18500000` = â‚¦185,000); formatted `â‚¦` strings only in presentation.
- **Dates:** ISO-8601 UTC in API; `Africa/Lagos` rendering in UI.
- **Uploads:** `multipart/form-data`, 10 MB default cap (matches assignment form), allowlist `pdf,doc,docx,jpg,png,webp`; virus-scan hook point.
- **Rate limits:** login `10/min/IP`, contact/admissions-public `30/min/IP`, general `300/min/user`.

---

## 4. Auth module (`/auth`)

Login page fields today: *portal role (UX hint) + ID-or-email + password*, plus *recovery mode*. Backend:

| Method & path | Access | Purpose | Notes |
|---|---|---|---|
| `POST /auth/login` | public | `{ identity, password }` â†’ `{ accessToken, user: { id, role, name, portals[] } }` + refresh cookie | `identity` = email OR staff/student code. Rate-limited. Returns `mustChangePassword` flag for first login |
| `POST /auth/refresh` | cookie | Rotate refresh â†’ new access token | Reuse detection â†’ revoke family |
| `POST /auth/logout` | auth | Revoke refresh family | |
| `POST /auth/recovery/request` | public | `{ identity }` â†’ always `200` (no enumeration) + SMS/email ticket for office | Matches "contact the school office" copy |
| `POST /auth/recovery/confirm` | office/admin | `{ ticket, newPassword }` + audit log | Admin-assisted reset (no self-serve link in MVP) |
| `GET /auth/me` | auth | Current user + role + linked profiles (studentâ†”parentâ†”staff) + portal permissions | Powers `DashboardLayout` user card + sidebar filtering |
| `PATCH /auth/me/password` | auth | Change password | Argon2id, min 8 chars |

Example â€” `POST /auth/login`:

```json
// request
{ "identity": "LWU/2024/0312", "password": "â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢" }
// response 200
{ "data": {
    "accessToken": "eyJâ€¦",
    "user": { "id": "uuid", "role": "student", "name": "Daniel E.",
      "student": { "code": "LWU/2024/0312", "class": "JSS 2 Diamond" } }
}, "message": "Welcome back, Daniel" }
```

---

## 5. Core data models

Prisma-style sketch (Postgres). Only fields the UI actually displays are required in MVP; the rest are marked P2.

```prisma
model User        { id String @id, role Role, name String, email String? @unique,
                   phone String?, passwordHash String, status Active|Suspended,
                   studentProfile Student? , staffProfile Staff?, parentProfile Parent?,
                   createdAt DateTime, updatedAt DateTime }
model Student     { id String @id, code String @unique, // LWU/2024/0312
                   userId String @unique, firstName String, lastName String,
                   gender String?, dob DateTime?, photoUrl String?,
                   classId String, guardians Parent[] , status Enrolled|Graduated|Withdrawn }
model Parent      { id String @id, userId String @unique, occupation String?,
                   children Student[], address String? }
model Staff       { id String @id, staffCode String @unique, userId String @unique,
                   department String?, designation String?, // HOD Sciencesâ€¦
                   subjects Subject[], classes Class[], periodsPerWeek Int?,
                   employmentStatus Active|OnLeave|Exited }
model AcademicSession { id String @id, name String @unique, // "2026/27"
                   terms Term[] , isCurrent Boolean }
model Term        { id String @id, sessionId String, name String, // First Term
                   startsAt DateTime, endsAt DateTime, isCurrent Boolean }
model Class       { id String @id, name String @unique, // JSS 2 Diamond
                   level String, // JSS 2  programme EarlyYears|Primary|Secondary
                   classTeacherId String?, room String?, capacity Int? }
model Subject     { id String @id, name String @unique, code String @unique, category String? }
model TimetableSlot { id String @id, classId String, subjectId String, staffId String,
                   dayOfWeek Int, startsAt String, endsAt String, room String?, termId String }
model Attendance  { id String @id, studentId String, classId String, date DateTime,
                   status Present|Late|Absent|Excused, markedBy String, @@unique([studentId, date]) }
model Assignment  { id String @id, title String, instructions String?, classId String,
                   subjectId String, teacherId String, dueAt DateTime,
                   attachmentUrl String?, maxScore Int @default(20),
                   status Draft|Published|Closed, termId String }
model Submission  { id String @id, assignmentId String, studentId String,
                   fileUrl String?, note String?, submittedAt DateTime,
                   score Float?, feedback String?, status Submitted|Late|Graded }
model ResultEntry { id String @id, studentId String, subjectId String, classId String,
                   termId String, ca Float, exam Float, total Float, grade String,
                   status Draft|Approved|Published, teacherRemark String?,
                   @@unique([studentId, subjectId, termId]) }
model FeeStructure{ id String @id, programme String, termId String, tuitionKobo Int,
                   registrationKobo Int, boardingKobo Int, otherKobo Int, dueDate DateTime }
model Invoice     { id String @id, invoiceNo String @unique, studentId String, termId String,
                   amountKobo Int, paidKobo Int, balanceKobo Int,
                   status Unpaid|PartPaid|Paid|Overdue, dueDate DateTime }
model Payment     { id String @id, txnRef String @unique, invoiceId String,
                   amountKobo Int, method Card|Transfer|Cash|USSD, provider Paystack|Flutterwave|Offline,
                   providerRef String?, status Pending|Confirmed|Failed, receiptUrl String?,
                   receivedAt DateTime }
model AdmissionApplication { id String @id, applicantName String, dob DateTime?,
                   classSought String, guardianName String, guardianPhone String,
                   guardianEmail String?, documents Json?, // birth cert, reportâ€¦
                   stage Enquiry|Documents|Interview|Offer|Accepted|Enrolled|Rejected,
                   entranceScore Float?, notes String? }
model VirtualLesson { id String @id, title String, topic String, subjectId String,
                   teacherId String, classId String, startsAt DateTime, durationMins Int,
                   joinUrl String, notesUrl String?, recordingUrl String?,
                   status Scheduled|Live|Ended|Cancelled }
model Announcement{ id String @id, title String, body String, category News|Events|Announcements|Academic|Sports|Cultural,
                   coverUrl String?, audience All|Students|Parents|Staff,
                   publishedAt DateTime?, isPublished Boolean }
model Event       { id String @id, title String, startsAt DateTime, endsAt DateTime?,
                   location String?, description String? }
model MessageThread { id String @id, subject String, participants String[], // P2
                   updatedAt DateTime }
model GalleryImage{ id String @id, url String, category Campus|Academics|Students|Sports|Cultural|Events|Staff,
                   caption String?, takenAt DateTime? }
model ServiceItem { id String @id, slug String @unique, name String, summary String,
                   description String, features Json?, imageUrl String?, ctaLabel String? }
model ContactEnquiry { id String @id, name String, email String, phone String?,
                   department Admissions|Catering|Coaching|General|Portal|Other,
                   subject String?, message String, status New|Replied|Closed }
model AuditLog    { id String @id, actorId String, action String, entity String,
                   entityId String, createdAt DateTime }
```

Computed server-side (never trust client): `Submission.status` (late if `submittedAt > dueAt`), `ResultEntry.total = ca + exam`, `grade` from thresholds (Â§7.6), `Invoice.balanceKobo`, class positions/averages, attendance %.

Grade thresholds (configurable in `Settings`, defaults):
`A â‰¥ 75 Â· B â‰¥ 65 Â· C â‰¥ 55 Â· D â‰¥ 45 Â· E â‰¥ 40 Â· F < 40` (tune with academic office).

---

## 6. Authorization matrix (enforced server-side)

| Capability | super_admin | admin | bursar | admissions | teacher | parent | student |
|---|---|---|---|---|---|---|---|
| Manage users/roles | âœ… | âœ… | â€” | â€” | â€” | â€” | â€” |
| Students CRUD / class assign | âœ… | âœ… | read | read | read own classes | read own children | read self |
| Staff CRUD | âœ… | âœ… | â€” | â€” | read | â€” | â€” |
| Sessions/terms/classes/subjects/timetable | âœ… | âœ… | â€” | â€” | read own | read own children | read own |
| Mark attendance | âœ… | âœ… | â€” | â€” | âœ… own classes | read own children | read self |
| Create assignments | âœ… | âœ… | â€” | â€” | âœ… own classes | â€” | â€” |
| Submit assignments | â€” | â€” | â€” | â€” | â€” | â€” | âœ… self |
| Grade submissions | âœ… | âœ… | â€” | â€” | âœ… own classes | read own children | read self |
| Enter/approve/publish results | âœ… | âœ… approve/publish | â€” | â€” | âœ… enter own | read own children (published) | read self (published) |
| Fee structures/invoices/reminders | âœ… | âœ… | âœ… | â€” | â€” | âœ… pay own children | âœ… view/pay self |
| Confirm offline payments | âœ… | âœ… | âœ… | â€” | â€” | â€” | â€” |
| Admissions pipeline | âœ… | âœ… | â€” | âœ… | â€” | apply (public) | â€” |
| Virtual lessons schedule | âœ… | âœ… | â€” | â€” | âœ… own | read | read/join own |
| News/events/gallery/services CMS | âœ… | âœ… | â€” | â€” | â€” | read | read |
| Contact enquiries | âœ… | âœ… | â€” | âœ… admissions queue | â€” | â€” | â€” |
| Reports/exports | âœ… | âœ… | âœ… finance | âœ… admissions | âœ… own classes | â€” | â€” |
| Settings | âœ… | âœ… | â€” | â€” | â€” | â€” | â€” |

Rules: (a) students see only `studentId = self`; (b) parents only linked `children[]`; (c) teachers only assigned `classes[]/subjects[]`; (d) unpublished results/scores return `403` to parent/student; (e) UI hiding â‰  security.

---

## 7. Endpoint catalog

Prefix: `/api/v1`. `ðŸ”’` = auth required. Roles in brackets.

### 7.1 Profile / dashboards (backs every `DashboardLayout` + tile)

| Method & path | Roles | Powers screen |
|---|---|---|
| `GET /me/overview` ðŸ”’ | student | **Student dashboard** tiles: term average, attendance %, pending count, fee balance |
| `GET /me/timetable?day=` ðŸ”’ | student, teacher | Timetable card (`day` default today) |
| `GET /me/upcoming?limit=3` ðŸ”’ | student | "Up next" assignments + live classes |
| `GET /teacher/overview` ðŸ”’ | teacher | **Teacher dashboard** tiles + week highlights |
| `GET /admin/overview` ðŸ”’ | admin, super_admin | **Admin dashboard** tiles, fee bars, agenda, latest applications |
| `GET /notifications` ðŸ”’ | all | Topbar bell: `{ id, title, body, read, createdAt }`; `PATCH /notifications/:id/read` |

### 7.2 Academic core â€” sessions, classes, subjects, timetable

| Method & path | Roles | Notes |
|---|---|---|
| `GET /sessions` / `POST /sessions` / `PATCH /sessions/:id` | read all auth; write admin | `{ name, terms[], isCurrent }` |
| `GET /terms?sessionId=` etc. | read auth; write admin | `{ name, startsAt, endsAt, isCurrent }` |
| `GET /classes` `POST /classes` `GET /classes/:id` `PATCH /classes/:id` | read auth (scoped); write admin | Pupil count + teacher populated. Filters `?level=&programme=` |
| `GET /classes/:id/pupils` ðŸ”’ | teacher own, admin | **TeacherClassesPage** pupil list |
| `GET /subjects` `POST /subjects` `PATCH /subjects/:id` | read auth; write admin | |
| `GET /timetable?classId=&day=` ðŸ”’ | scoped read | **Student/Teacher dashboards** |
| `POST /timetable` `PATCH /timetable/:id` `DELETE /timetable/:id` | admin | Bulk upsert `POST /timetable/bulk` supported |

### 7.3 Students (`AdminStudentsPage` + student self-service)

| Method & path | Roles | Notes |
|---|---|---|
| `GET /students?search=&classId=&feeStatus=&page=` ðŸ”’ | admin, teacher (own classes), parent (own children) | Directory with `feeStatus, average, guardian` joined. This is the admin table |
| `POST /students` ðŸ”’ | admin | Create + auto-create `User` + link guardians. `201` returns credentials ticket |
| `GET /students/:id` ðŸ”’ | scoped (self/child/own-class/admin) | Full profile: bio, class, guardians, attendance %, average, fee summary |
| `PATCH /students/:id` ðŸ”’ | admin | Edit bio, reassign `classId` (audit-logged) |
| `POST /students/:id/guardians` ðŸ”’ | admin | `{ parentId }` link |
| `PATCH /students/:id/status` ðŸ”’ | admin | Enrolled/Graduated/Withdrawn |
| `GET /students/:id/report-card?termId=` ðŸ”’ | scoped, published only | PDF stream â†’ **Download report card** button |

### 7.4 Staff (`AdminTeachersPage`)

| Method & path | Roles | Notes |
|---|---|---|
| `GET /staff?search=&status=&department=` ðŸ”’ | admin | Directory + `periodsPerWeek, classes[]` |
| `POST /staff` / `GET /staff/:id` / `PATCH /staff/:id` ðŸ”’ | admin | Assign `subjectIds[], classIds[]`, leave status |
| `GET /teacher/classes` ðŸ”’ | teacher | **TeacherClassesPage** table |
| `POST /teacher/classes/:id/live` ðŸ”’ | teacher own | Creates/returns `VirtualLesson` + join URL (**Start live**) |

### 7.5 Admissions (public apply + `AdminAdmissionsPage` pipeline)

Public (rate-limited, captcha P2):

| Method & path | Notes |
|---|---|
| `POST /public/admissions/apply` | `{ applicantName, dob, classSought, guardianName, guardianPhone, guardianEmail? }` â†’ `201 { applicationId, nextSteps }` â€” **Apply Now** |
| `POST /public/admissions/:id/documents` | `multipart` birth cert / report / photo (5 MB each) |
| `GET /public/admissions/requirements` | Entry requirements per level â€” Admissions page |
| `GET /public/admissions/dates` | Deadlines, assessment date, resumption |

Staff pipeline (`admissions, admin`):

| Method & path | Powers |
|---|---|
| `GET /admissions?stage=&classSought=&search=` | Queue table + 4 tiles (enquiries/interviews/offers/enrolled) |
| `GET /admissions/:id` / `PATCH /admissions/:id` | Review, `stage`, `entranceScore`, `notes` |
| `POST /admissions/:id/interview` | `{ at, venue }` â†’ SMS/email invite |
| `POST /admissions/:id/offer` | Generates offer letter PDF + notifies guardian |
| `POST /admissions/:id/enroll` | **Atomic:** creates `Student` + guardian `User`s + first `Invoice` â†’ returns `studentCode` |

### 7.6 Assignments & submissions

Teacher (`TeacherAssignmentsPage`):

| Method & path | Notes |
|---|---|
| `GET /assignments?classId=&status=&mine=1` ðŸ”’ | Teacher table (submitted x/y computed) |
| `POST /assignments` ðŸ”’ | teacher own classes; `{ title, instructions?, classId, subjectId, dueAt(future), maxScore?, attachment? }` â†’ `201`. Admin may post to any class |
| `GET /assignments/:id` / `PATCH /assignments/:id` / `DELETE /assignments/:id` ðŸ”’ | Edit until first submission; delete only Draft |
| `GET /assignments/:id/submissions` ðŸ”’ | Grading queue: pupil, file, submittedAt, late flag |
| `PATCH /submissions/:id/grade` ðŸ”’ | `{ score â‰¤ maxScore, feedback? }` â†’ status Graded, notifies pupil |
| `GET /assignments/export?classId=&termId=` ðŸ”’ | CSV marks export (**Export marks**) |

Student (`StudentAssignmentsPage`):

| Method & path | Notes |
|---|---|
| `GET /my/assignments?status=` ðŸ”’ | student; statuses `upcoming|submitted|late|graded` |
| `POST /my/assignments/:id/submit` ðŸ”’ | student; `multipart { file, note? }`; resubmit allowed before `dueAt`; late accepted + flagged (configurable) |
| `GET /my/assignments/:id` ðŸ”’ | Detail + teacher feedback + score |

Admin (`AdminAssignmentsPage`): `GET /admin/assignments/summary?termId=` â†’ per-class completion % + workload; read-only monitor.

### 7.7 Results & report cards

Teacher entry (`TeacherResultsPage`):

| Method & path | Notes |
|---|---|
| `GET /results/entry?classId=&subjectId=&termId=` ðŸ”’ | teacher own; draft grid (pupil Ã— CA/exam) |
| `PUT /results/entry` ðŸ”’ | teacher own; bulk upsert `[{ studentId, ca 0â€“30, exam 0â€“70 }]`; server computes `total, grade`; `422` if class closed |
| `POST /results/submit?classId=&subjectId=&termId=` ðŸ”’ | teacher â†’ status Draftâ†’Submitted (locks editing; HOD/admin can unlock) |

Student (`StudentResultsPage`):

| Method & path | Notes |
|---|---|
| `GET /my/results?termId=` ðŸ”’ | student; **published only**: subjects + CA/exam/total/grade/remark, average, position, attendance, teacher + principal remarks |
| `GET /my/results/report-card?termId=` ðŸ”’ | PDF stream |

Admin (`AdminResultsPage`):

| Method & path | Notes |
|---|---|
| `GET /admin/results/broadsheets?termId=` ðŸ”’ | Per-class average + status Ready/Needs correction |
| `POST /admin/results/:classId/approve` / `/publish` / `/unpublish` ðŸ”’ | Approval chain; publish triggers parent/student notifications |

### 7.8 Fees & payments (StudentFeesPage + AdminFeesPage)

    again â€” `:invoiceId` endpoints are per-invoice so a pupil with split payments stays reconcilable.

| Method & path | Roles | Notes |
|---|---|---|
| `GET /fee-structures?programme=&termId=` | auth read; admin write | **Fee table** on Admissions page (public variant `GET /public/fees?programme=`) |
| `POST /fee-structures` / `PATCH /fee-structures/:id` ðŸ”’ | admin, bursar | `{ programme, termId, tuitionKobo, registrationKobo, boardingKobo, otherKobo, dueDate }` |
| `GET /my/invoices` ðŸ”’ | student, parent (child-scoped `?studentId=`) | **Fee history** table + 3 tiles (outstanding / paid-session / next-due) |
| `GET /my/invoices/:id` ðŸ”’ | scoped | Line items + receipts |
| `POST /my/invoices/:id/pay` ðŸ”’ | student/parent | `{ amountKobo, provider: paystack }` â†’ `201 { paymentId, authorizationUrl }` â€” **Pay now** |
| `GET /payments/verify?reference=` ðŸ”’ | payer | Poll after redirect; confirms + links receipt |
| `POST /webhooks/paystack` | provider-signed | Source of truth for confirm (`Confirmed` + receipt PDF + SMS). Verify signature, idempotent on `txnRef` |
| `GET /invoices?status=&classId=&search=` ðŸ”’ | admin, bursar | **Admin directory** + 4 tiles (expected/collected/outstanding/overdue>30d) |
| `POST /invoices` ðŸ”’ | admin, bursar | Raise single/bulk invoices for term |
| `GET /payments?status=&from=&to=` ðŸ”’ | admin, bursar | **Transactions** table |
| `POST /payments/:id/confirm` ðŸ”’ | admin, bursar | Confirm cash/transfer at office (dual-control P2) |
| `POST /invoices/remind` ðŸ”’ | admin, bursar | `{ classId?|overdueOnly, channel: sms+email }` â†’ queued jobs â€” **Send reminders (96)** |
| `GET /invoices/export?termId=&format=csv` ðŸ”’ | admin, bursar | **Export ledger** |
| `GET /invoices/:id/receipt` ðŸ”’ | scoped | PDF receipt â€” **Download invoice/receipt** |

### 7.9 Attendance (needed by tiles; no dedicated UI page yet â€” add P2)

| Method & path | Roles | Notes |
|---|---|---|
| `POST /attendance/mark` ðŸ”’ | teacher own, admin | `{ classId, date, records: [{ studentId, status }] }` idempotent per day |
| `GET /attendance?classId=&from=&to=` ðŸ”’ | scoped | History + % (Student 96% tile, Admin 94% tile) |
| `GET /students/:id/attendance?termId=` ðŸ”’ | scoped | Per-pupil trend for report card |

### 7.10 Virtual classes (Student + Admin pages)

| Method & path | Roles | Notes |
|---|---|---|
| `GET /virtual-lessons?mine=1&from=&to=` ðŸ”’ | student (own classes), teacher, admin | Scheduled cards: topic/teacher/time/duration/status |
| `POST /virtual-lessons` ðŸ”’ | teacher own, admin | `{ title, topic, subjectId, classId, startsAt(future), durationMins, joinUrl?, notes? }` â€” **Schedule class** |
| `GET /virtual-lessons/:id` / `PATCH /virtual-lessons/:id` / `DELETE /virtual-lessons/:id` ðŸ”’ | owner/admin | Attach `notesUrl`, `recordingUrl` post-lesson |
| `GET /virtual-lessons/live` ðŸ”’ | student | **Live-now banner** (status=Live, own classes) |
| `POST /virtual-lessons/:id/attendance` ðŸ”’ | teacher | Join log â†’ attendance assist |

### 7.11 CMS â€” public site + `AdminNewsPage` (+ future gallery/services editors)

Public (cached 60 s, no auth):

```
GET /public/hero-slides
GET /public/stats
GET /public/programmes            GET /public/programmes/:slug
GET /public/services              GET /public/services/:slug
GET /public/facilities
GET /public/student-life
GET /public/news?category=&search=      GET /public/news/:slug
GET /public/events?upcoming=1
GET /public/gallery?category=
GET /public/staff
GET /public/faqs?scope=academics|admissions|general
GET /public/testimonials
GET /public/settings                # address, phones, email, hours (Footer/Contact)
POST /public/contact                 # contact form â†’ ContactEnquiry + email to office
```

Admin CMS (`admin`): full CRUD on each:

```
CRUD /cms/hero-slides  /cms/programmes  /cms/services  /cms/facilities
CRUD /cms/news  (+ POST /cms/news/:id/publish|unpublish)   # AdminNewsPage
CRUD /cms/events  /cms/gallery  /cms/staff  /cms/faqs  /cms/testimonials
GET  /contact-enquiries  PATCH /contact-enquiries/:id   # office inbox
```

News article schema: `{ title, slug, category, excerpt, body(markdown), coverUrl, author, publishedAt, isPublished }`. Gallery: `{ url, category, caption, takenAt }`.

### 7.12 Documents & uploads

| Method & path | Notes |
|---|---|
| `POST /uploads` ðŸ”’ | `multipart` â†’ `{ url, key, size, mime }`; private-by-default ACL; signed URLs (15 min) for report cards/receipts |
| `GET /my/documents?termId=` ðŸ”’ | student: report cards, receipts, admission docs (**Documents** per product spec) |

### 7.13 Messaging/notifications (bell + P2 threads)

MVP: announcements + notifications only (no free-form chat â€” avoids moderation scope).

| Method & path | Notes |
|---|---|
| `GET /announcements?audience=` ðŸ”’ | Scoped feed (Student dashboard "Announcements") |
| `POST /announcements` ðŸ”’ | admin; `{ title, body, category, audience, publishAt? }` |
| `GET /notifications` + `PATCH /notifications/:id/read` + `POST /notifications/read-all` ðŸ”’ | Grades published, fee receipt, admission offer, class starting |

P2: `MessageThread` endpoints (parentâ†”teacher, office inbox) with abuse-report + retention policy.

### 7.14 Reports & exports (admin)

```
GET /reports/overview?termId=                    # one payload for AdminDashboard
GET /reports/fees?termId=&groupBy=programme      # CSV/PDF
GET /reports/results?termId=&classId=
GET /reports/attendance?from=&to=&classId=
GET /reports/admissions?from=&to=
GET /reports/staff-workload?termId=
```

All support `?format=csv|pdf` (default JSON). Generate async for >5k rows â†’ `202 { jobId }` + `GET /jobs/:id` download link.

### 7.15 Settings (`AdminSettingsPage`)

| Method & path | Notes |
|---|---|
| `GET /settings` / `PATCH /settings` ðŸ”’ admin | `{ school: { name, address, phones[], email, logoUrl }, session: { currentTermId, termDates, midtermBreak }, grading: thresholds, payments: { paystackPublicKey, lateFeeKobo }, portal: { roles[] } }` |
| `GET /settings/roles` / `PATCH /settings/roles/:role` ðŸ”’ super_admin | Permission toggles backing the Roles & access card |

---

## 8. Request/response examples (copy-paste contracts)

**Bulk score entry** â€” `PUT /results/entry`:

```json
{ "classId": "uuid", "subjectId": "uuid", "termId": "uuid",
  "entries": [{ "studentId": "uuid", "ca": 28, "exam": 62 }] }
// 200 â†’ { "data": { "saved": 42, "average": 81.2, "status": "Draft" } }
// 422 â†’ { "error": { "code": "TERM_CLOSED", "message": "Term is locked for editing" } }
```

**Assignment submit** â€” `POST /my/assignments/:id/submit` (`multipart/form-data`):
`file=<pdf|doc|jpg â‰¤10MB>`, `note="â€¦" (optional)` â†’
`201 { "data": { "submissionId": "uuid", "status": "Submitted", "submittedAt": "2026-10-06T14:02:00Z", "isLate": false } }`

**Invoice pay init** â€” `POST /my/invoices/:id/pay`:
`{ "amountKobo": 4500000, "provider": "paystack" }` â†’
`201 { "data": { "paymentId": "uuid", "txnRef": "TXN-90413", "authorizationUrl": "https://checkout.paystack.com/â€¦" } }`

---

## 9. Validation rules (server-side, exhaustive)

- Emails lowercase + unique; phones E.164 (`+234â€¦`); codes match `^LWU\/\d{4}\/\d{4}$` (students) / `^LWU\/T\/\d{3}$` (staff).
- `dueAt/startsAt` must be future on create; `ca 0â€“30`, `exam 0â€“70`, `score â‰¤ maxScore`.
- Invoice pay: `1 â‰¤ amountKobo â‰¤ balanceKobo`; no double-confirm (idempotency key `txnRef`).
- Uploads: MIME allowlist + 10 MB (docs 5 MB); filename sanitized; signed-URL expiry.
- Admissions: guardian phone required; classSought âˆˆ offered levels; duplicate phone+name within 30 days â†’ `409` with existing ref.

---

## 10. Frontend wiring map (replace mocks file-by-file)

| Frontend file | Mock to delete | Endpoints to call |
|---|---|---|
| `src/data/dashboard.ts` (`studentOverview`, `studentFees`, `studentResults`, `studentAssignments`, `virtualClasses`, `teacherOverview`, `adminOverview`) | entire mock block | Â§7.1â€“7.10 per row below |
| `StudentDashboardPage.tsx` | `studentOverview`, slice of `studentAssignments`, `virtualClasses` | `GET /me/overview`, `GET /me/timetable?day=today`, `GET /my/assignments?status=upcoming&limit=3`, `GET /virtual-lessons?mine=1&upcoming=1` |
| `StudentFeesPage.tsx` | `studentFees` | `GET /my/invoices`, `POST /my/invoices/:id/pay`, `GET /invoices/:id/receipt` |
| `StudentResultsPage.tsx` | `studentResults` | `GET /my/results?termId=`, `GET /my/results/report-card?termId=` |
| `StudentAssignmentsPage.tsx` | `studentAssignments` | `GET /my/assignments`, `POST /my/assignments/:id/submit` |
| `StudentVirtualClassPage.tsx` | `virtualClasses` | `GET /virtual-lessons/live`, `GET /virtual-lessons?mine=1` |
| `TeacherDashboardPage.tsx` | `teacherOverview` | `GET /teacher/overview`, `GET /assignments?mine=1&status=collecting`, `GET /me/timetable?day=` |
| `TeacherAssignmentsPage.tsx` | local `assignments` const | `POST /assignments`, `GET /assignments?mine=1`, `GET /assignments/:id/submissions`, `PATCH /submissions/:id/grade`, `GET /assignments/export` |
| `TeacherResultsPage.tsx` | local `classResults` | `GET /results/entry?â€¦`, `PUT /results/entry`, `POST /results/submit?â€¦` |
| `TeacherClassesPage.tsx` | local `classes` | `GET /teacher/classes`, `POST /teacher/classes/:id/live`, `GET /classes/:id/pupils` |
| `AdminDashboardPage.tsx` | `adminOverview` + inline arrays | `GET /reports/overview?termId=`, `GET /admissions?limit=3` |
| `AdminStudentsPage.tsx` | local `rows` | `GET /students?â€¦`, `POST /students` |
| `AdminTeachersPage.tsx` | local `staff` | `GET /staff?â€¦`, `POST /staff` |
| `AdminAdmissionsPage.tsx` | local `apps` | `GET /admissions?â€¦`, `POST /admissions/:id/{interview,offer,enroll}` |
| `AdminFeesPage.tsx` | local `txns` | `GET /invoices?â€¦`, `GET /payments?â€¦`, `POST /invoices/remind`, `GET /invoices/export` |
| `AdminResultsPage.tsx` | inline broadsheets | `GET /admin/results/broadsheets?termId=`, `POST /admin/results/:classId/{approve,publish}` |
| `AdminAssignmentsPage.tsx` | inline rows | `GET /admin/assignments/summary?termId=` |
| `AdminVirtualClassPage.tsx` | inline rows | `GET /virtual-lessons?â€¦`, `POST /virtual-lessons` |
| `AdminNewsPage.tsx` | local `seed` | `CRUD /cms/news`, `POST /cms/news/:id/publish|unpublish` |
| `AdminSettingsPage.tsx` | defaults in JSX | `GET /settings`, `PATCH /settings`, `GET /settings/roles` |
| `LoginPage.tsx` | `notice=true` fake submit | `POST /auth/login`, `POST /auth/recovery/request` |
| Public pages (`Home/About/â€¦`) | `src/data/*.ts` | `GET /public/*` (Â§7.11); keep files as fallback until CMS live |

Auth wiring: axios/fetch interceptor â†’ attach `accessToken`, on `401` call `POST /auth/refresh` once then retry; on refresh-fail redirect `/login`. Route guards: `student/*` requires role student|parent-link|admin-override; `teacher/*` teacher|admin; `admin/*` admin|super_admin|scoped (bursarâ†’fees, admissionsâ†’admissions).

---

## 11. Non-functional requirements

- **Security:** Argon2id; JWT RS256; httpOnly+Secure+SameSite refresh cookies; CORS allowlist (site + vercel preview); Helmet headers; PII encryption at rest for DOB; audit log on all admin writes, password resets, payment confirms, result publishes.
- **Performance:** `GET /public/*` cached (Redis 60 s + CDN); DB indexes on `(studentId, termId)`, `(classId, date)`, `code`, `txnRef`; N+1 eliminated via Prisma `include`; p95 < 300 ms for lists.
- **Reliability:** Idempotent webhooks + pay-init keys; invoice/payment updates in DB transactions; nightly pg_dump + WAL archiving; RPO 24 h / RTO 4 h.
- **Observability:** Request-id logging, `/healthz` + `/readyz`, Sentry errors, UptimeRobot on login + pay-verify.
- **Accessibility/i18n:** API returns raw values (kobo, ISO dates); formatting (â‚¦, Africa/Lagos) stays in frontend per existing UI.

---

## 12. Environments & config

```bash
DATABASE_URL=postgres://â€¦
REDIS_URL=redis://â€¦
JWT_ACCESS_SECRET=â€¦          JWT_REFRESH_SECRET=â€¦
PAYSTACK_SECRET_KEY=â€¦       PAYSTACK_PUBLIC_KEY=â€¦
S3_ENDPOINT=â€¦  S3_BUCKET=â€¦  S3_ACCESS_KEY=â€¦  S3_SECRET_KEY=â€¦  CDN_URL=â€¦
SMS_API_KEY=â€¦               SMTP_URL=â€¦
FRONTEND_URL=https://learnwithuncletee.org
```

Envs: `local` (docker-compose pg+redis) â†’ `staging` (seeded demo: 42 JSS-2 pupils incl. Daniel E., staff Balogun/Okoye/Ibrahim/Eze) â†’ `production`.

---

## 13. Build order (MVP-first, matches existing UI)

1. **P0 â€” Auth + Me + Roles** (Â§4, Â§6): unblocks all portals; Login page goes live.
2. **P0 â€” Academic core** (sessions/terms/classes/subjects/timetable): unblocks every dashboard tile.
3. **P0 â€” Students/Staff CRUD + CMS read (`/public/*`)**: public site becomes dynamic; admin directories work.
4. **P1 â€” Assignments + Results**: student/teacher core loop (submit â†’ grade â†’ publish â†’ report card).
5. **P1 â€” Fees + Paystack + Admissions enroll**: money + intake.
6. **P2 â€” Virtual lessons, notifications, attendance history, reports/exports, messages, settings-roles.**

Acceptance per phase: each frontend page in Â§10 renders zero-mock data; `tsc` + smoke test (login as each role â†’ visit every sidebar link â†’ 200s) green.

---

## 14. Open questions for the school (block grading/money accuracy)

1. Grading thresholds + CA/exam split (currently assumed 30/70)?
2. Fee amounts per programme/term + late-fee policy?
3. Paystack merchant account owner + settlement account?
4. Result publishing approver (HOD vs principal) + correction window?
5. Late-submission policy (accept + flag vs reject)?
6. Official class list, rooms, capacity, entry requirements per level?
7. SMS sender ID + who pays per-message costs?

---

## Appendix A â€” Full route table (alphabetical, implementation checklist)

```
POST /admissions/:id/enroll  PATCH /admissions/:id  GET /admissions  GET /admissions/:id
POST /admissions/:id/interview  POST /admissions/:id/offer
GET  /admin/assignments/summary  GET /admin/overview
GET  /admin/results/broadsheets  POST /admin/results/:classId/approve|publish|unpublish
CRUD /announcements (GET scoped, POST admin)
POST /assignments  GET /assignments  GET|PATCH|DELETE /assignments/:id
GET  /assignments/:id/submissions  GET /assignments/export
POST /attendance/mark  GET /attendance
POST /auth/login|refresh|logout  POST /auth/recovery/request|confirm
GET  /auth/me  PATCH /auth/me/password
GET  /classes  POST /classes  GET|PATCH /classes/:id  GET /classes/:id/pupils
CRUD /cms/events|faqs|facilities|gallery|hero-slides|news|programmes|services|staff|testimonials
POST /cms/news/:id/publish|unpublish
GET  /contact-enquiries  PATCH /contact-enquiries/:id
POST /fee-structures  PATCH /fee-structures/:id  GET /fee-structures
GET  /invoices  POST /invoices  GET /invoices/:id/receipt  POST /invoices/remind  GET /invoices/export
GET  /me/overview  GET /me/timetable  GET /me/upcoming
GET  /my/assignments  POST /my/assignments/:id/submit  GET /my/assignments/:id
GET  /my/documents  GET /my/invoices  GET|POST /my/invoices/:id/pay
GET  /my/results  GET /my/results/report-card
GET  /notifications  PATCH /notifications/:id/read  POST /notifications/read-all
GET  /payments  POST /payments/:id/confirm  GET /payments/verify
POST /public/admissions/apply  POST /public/admissions/:id/documents
GET  /public/admissions/dates|requirements
GET  /public/events|facilities|faqs|gallery|hero-slides|news|news/:slug|programmes|programmes/:slug
GET  /public/services|services/:slug|settings|staff|stats|student-life|testimonials
POST /public/contact  GET /public/fees
GET  /reports/attendance|admissions|fees|overview|results|staff-workload
PUT  /results/entry  GET /results/entry  POST /results/submit
GET  /sessions  POST|PATCH /sessions/:id  (+ terms equivalents)
GET  /settings  PATCH /settings  GET|PATCH /settings/roles
GET  /staff  POST /staff  GET|PATCH /staff/:id
GET  /students  POST /students  GET|PATCH /students/:id
POST /students/:id/guardians  PATCH /students/:id/status  GET /students/:id/attendance|report-card
GET  /subjects  POST|PATCH /subjects/:id
GET  /teacher/classes  POST /teacher/classes/:id/live  GET /teacher/overview
GET  /timetable  POST /timetable|/bulk  PATCH|DELETE /timetable/:id
POST /uploads  GET /virtual-lessons|/live  POST /virtual-lessons
GET|PATCH|DELETE /virtual-lessons/:id  POST /virtual-lessons/:id/attendance
POST /webhooks/paystack  GET /healthz|/readyz  GET /jobs/:id
```

*End of plan. Next step: scaffold NestJS modules in Â§13 order and generate OpenAPI from this file.*
