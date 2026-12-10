# Showtime - Event Management & Registration Platform

Organizations sign up, create events, build a public landing page and a custom registration form, set free ticket categories, publish a public link, and manage participants from a dashboard. All tickets are free (no payment).

Built for the Addon Shareware Pvt Ltd hiring assignment.

## Live demo

- Visit: <https://frontend-gules-theta-19.vercel.app/>

- See Demo Event: <https://frontend-gules-theta-19.vercel.app/event/king>

**Test organization login** (use this one only):
- Email: <showtime@org.com>
- Password: <demo@showtime>

**Admin login** (`/admin/login`):
- Email: <admin@showtime.admin>
- Password: <tdtyjs@3479>

Note: new sign-ups on the live site cannot receive the OTP email, because
the email service has no verified domain. To try sign-up, run the project
locally with your own SMTP or Resend settings (see Setup).


** Youtube Link: 
- <https://youtu.be/zk3B_pZy4AI>

## Tech stack and why

| Part | Choice | Why |
| --- | --- | --- |
| Frontend | React + Vite, JavaScript | Fast to build, I'm Proficient in this stack   |
| Styling | Tailwind CSS + shadcn/ui style components | Reusable, consistent UI with light and dark mode |
| Routing / HTTP | React Router, Axios | Simple and standard |
| Forms | React Hook Form + Zod | Client-side validation with clear rules |
| Charts / drag-drop | Recharts, dnd-kit | Registration charts and reordering |
| Backend | Node.js + Express | Small, clear REST API, I'm Proficient |
| Database | MongoDB (Mongoose) | Landing pages, forms and answers are flexible JSON-like data, so a document database fits well |
| Auth | JWT + bcrypt, email OTP | Stateless login, hashed passwords, verified emails |
| Email | Nodemailer over SMTP (works with Resend) | OTP and confirmation emails |
| Images / files | Cloudinary (optional) | Banner, logo and form file uploads |

## Setup (run locally)

You need Node.js 18+ and a MongoDB database (local or MongoDB Atlas).

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env     # then fill in the values
npm run dev              # runs on http://localhost:5000
```

`.env` values (see `backend/.env.example`):

| Variable | Needed | What it is |
| --- | --- | --- |
| `PORT` | yes | Server port (5000) |
| `MONGODB_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | Random secret, 32+ characters |
| `OTP_SECRET` | yes | A different random secret for OTP hashing |
| `CLIENT_URL` | yes | Frontend URL, for CORS (`http://localhost:5173`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | yes for email | SMTP details. For Resend: host `smtp.resend.com`, port `465`, secure `true`, user `resend`, pass = your Resend API key |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | optional | Needed for image upload and the file-upload form field |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | optional | Platform admin login. Empty = admin panel disabled |

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev              # runs on http://localhost:5173
```

| Variable | What it is |
| --- | --- |
| `VITE_API_URL` | Backend API URL, e.g. `http://localhost:5000/api` |
| `VITE_ENABLE_IMAGE_UPLOAD` | `true` only if Cloudinary is set up (shows upload buttons) |

### 3. Tests

```bash
cd backend && npm test      # backend unit tests
cd frontend && npm test     # frontend unit tests
```

## Test credentials

Create these accounts after setup (replace with what you use):

- **Organization:** `<org email>` / `<password>` (sign up, then enter the email OTP)
- **Admin:** the `ADMIN_EMAIL` / `ADMIN_PASSWORD` from the backend `.env`, login at `/admin/login`

## Database schema

Three collections. Ticket categories, landing page and form fields live inside the Event document because they always belong to one event.

```
Organization 1 ──── N Event 1 ──── N Registration
```

**Organization**: name, email (unique), phone, password (hashed), logo, description, emailVerified, isActive, OTP fields.

**Event**: organization (ref), name, slug (unique, public URL), description, category, date, startTime, endTime, mode (online/offline), venue, meetingLink, organizerName, contactEmail, contactPhone, banner, logo, images[], promoVideo, status (draft/published/cancelled), takenDown, registrationSettings (isOpen, startDate, endDate, maxRegistrations), registrationsCount, and these embedded parts:
- `ticketCategories[]`: name, description, price (0), quantity, sold, isActive
- `landingPage`: template, theme (primaryColor, backgroundColor, fontFamily), sections[] (type, title, content, order, isVisible)
- `registrationFields[]`: label, name, type, placeholder, required, options, order, minLength, maxLength, min, max

**Registration**: event (ref), organization (ref), ticketCategory, ticketName, registrationCode (unique), attendeeName, attendeeEmail, attendeePhone, answers (all submitted fields), formSnapshot (the form at that time), status (confirmed/cancelled), checkedIn, checkedInAt.

Important rule: one confirmed registration per email per event (unique index).

## Features completed

**Core (modules 1-9)**
- Organization sign-up (name, email, phone, password, logo, description), email OTP verification, login, logout
- Each organization sees and changes only its own data (checked on the server)
- Dashboard: total/active events, total registrations, upcoming and past events, recent registrations, create-event shortcut, profile edit in Settings
- Event creation in steps: details, location, contact, banner and logo
- Landing page builder: 4 templates, headings and description, sections (About, Schedule, Speakers, Sponsors, Venue, FAQ, Contact), add/remove/reorder, colors and fonts, preview
- Dynamic registration form: add/remove fields, required or optional, 9 field types, custom options, validation
- Ticket categories: quantity per category, max registrations, start and end dates, remaining seats shown, registration closes automatically when full or after the end date
- Publish, unpublish, close registrations, readable public link (`/event/<slug>`) that works without login
- Registration: all answers saved, unique registration ID, ticket category saved, confirmation page, confirmation email
- Event dashboard: registrations per ticket category, seats remaining, participant list and details, search by name/email/phone, filter by ticket and date, CSV export, check-in by code, edit/cancel/delete event

**Bonus**
- Admin panel: view all organizations and events, platform totals, activate/deactivate organizations, take down events
- QR code ticket (downloadable) on the confirmation page
- Drag-and-drop reordering for landing sections and form fields
- Extra templates (Modern, Minimal, Bold, Classic)
- Registrations-over-time charts
- Multiple event images and a promo video link
- File-upload form field
- Custom validation rules (min/max length, number range)
- Unit tests (backend and frontend)

## Features skipped

- Payments (not needed, all tickets are free)
- Admin account creation screen (the admin is set through `.env`)

## Assumptions

- All tickets are free, so price is always 0.
- Organizations must verify their email with an OTP before they can log in.
- One email can register once per event.
- A cancelled registration frees its seat, and the same email can register again.
- Events with registrations cannot be deleted, only cancelled, to keep attendee history.
- A single platform admin is configured in `.env` instead of being stored in the database.
- Landing page content is stored as flexible JSON, so new section types can be added without a database change.
