# Showtime Frontend

The web app for **Showtime**, an event management and registration platform. Organizers create events, build a landing page, a registration form and free ticket categories, publish a public page, and manage participants and check-in. It talks to the existing Showtime backend (`../backend`).

## Tech stack

- React 19 + Vite (JavaScript only)
- Tailwind CSS v4 with shadcn/ui-style components (Radix UI primitives, in `src/components/ui`)
- React Router DOM, Axios, Lucide React icons, Recharts
- React Hook Form + Zod (login, signup and event forms only)
- Sonner for toasts

## Installation

```bash
cd frontend
npm install
cp .env.example .env     # then edit if your backend is not on port 5000
npm run dev              # http://localhost:5173
```

Other commands: `npm run build` (production build into `dist/`) and `npm run preview`.

## Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000/api` | Base URL of the backend API |
| `VITE_ENABLE_IMAGE_UPLOAD` | `false` | Set to `true` only if Cloudinary is configured in the backend. Shows the "Upload banner/logo" buttons |

Restart `npm run dev` after changing `.env`.

## Running frontend and backend together

1. Backend: set up `backend/.env` (see `backend/README.md`). `CLIENT_URL` must be `http://localhost:5173` so CORS allows the frontend. Then `cd backend && npm run dev`.
2. Frontend: `cd frontend && npm run dev`.
3. Open http://localhost:5173 and sign up. The OTP email is sent by the backend, so SMTP must be configured (see below).

### Sending the OTP email with Resend

The backend sends mail through SMTP (Nodemailer), and Resend provides an SMTP endpoint, so no backend code change is needed. In `backend/.env`:

```env
SMTP_HOST=smtp.resend.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=resend
SMTP_PASS=re_your_resend_api_key
EMAIL_FROM=Showtime <noreply@your-verified-domain.com>
```

`EMAIL_FROM` must use a domain verified in Resend. With the shared `onboarding@resend.dev` sender, Resend only delivers to your own account email.

## Main features

- **Auth**: signup, 6-digit email OTP verification with a 60 second resend countdown, login, session restore, protected routes, automatic logout when the token expires.
- **Dashboard**: statistics, registrations-per-event chart, recent registrations and event status overview, all from `GET /dashboard/stats`.
- **Events**: list, create, edit, publish / unpublish / cancel / delete with confirmation dialogs and the backend's own error messages.
- **Event page tabs** (`/events/:id/manage`): overview and publish checklist, landing page editor with live preview, registration form builder with preview, free ticket categories with registration settings, participants.
- **Public event page** (`/event/:slug`): no login needed. The registration form is drawn from the event's configured fields. After registering, the attendee sees their code and QR image.
- **Participants**: search, event / status / check-in filters, pagination, details dialog, cancel registration, CSV export, manual check-in by registration code and lookup by code.
- **Design**: light and dark mode (follows system by default), responsive from phone to desktop, glass surfaces, loading skeletons, empty and error states.

## Project structure

```text
src/
├── components/
│   ├── ui/        shadcn-style base components (button, dialog, select, ...)
│   ├── common/    reusable pieces (StatCard, ConfirmDialog, FormField, route guards, ...)
│   ├── layout/    Sidebar, Header
│   └── events/    event cards, tabs, public registration, participants panel
├── context/       AuthContext, ThemeContext
├── hooks/         useFetch, useDebounce, useCountdown
├── layouts/       AuthLayout, DashboardLayout
├── pages/         public, auth, dashboard, events, participants
├── services/      api.js (Axios instance) + one file per API area
└── utils/         formatting helpers, landing page section definitions
```

## API integration

- `src/services/api.js` creates one Axios instance. A request interceptor adds `Authorization: Bearer <token>` from `localStorage`; a response interceptor clears the token and sends the user to login on a 401 from a protected endpoint. `getErrorMessage()` turns backend errors (`message` and `errors[]`) into readable text.
- Only the JWT is stored in `localStorage`. Passwords and OTPs are never stored. The email being verified is kept in `sessionStorage` so a refresh does not lose it.
- Every endpoint listed in the project brief is used with its documented path and body. The event `_id` from the API is used for event-specific calls, and the ticket `id` for public registration.
- Things the backend decides, which the frontend mirrors for faster feedback: a required name and email field in the form, at least two options for choice fields, free tickets only (price is always sent as `0`), ticket quantity cannot go below tickets sold, and landing page theme limited to 7 fonts.
- The CSV export is requested with `responseType: "blob"` and saved as a file.

## Notes

- Landing page `content` is free-form JSON in the backend, so the frontend defines its own simple shape per section type (see `src/utils/landing.js`).
- Image upload and QR scanning are optional. Upload is behind `VITE_ENABLE_IMAGE_UPLOAD`; check-in uses manual code entry, which also works with a USB barcode scanner.
