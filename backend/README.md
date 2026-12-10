# Showtime Backend

MERN backend for the Showtime Event Management & Registration Platform.

## Features

- Organization signup with email OTP verification, resend cooldown/limits, bcrypt password hashing and JWT authentication.
- Organization-owned event creation, editing, publishing, cancellation and deletion.
- Unique public event slugs.
- Landing page templates, themes, sections, preview and Cloudinary image uploads.
- Configurable registration form with nine field types and server-side validation.
- Free ticket categories, ticket quantities, registration windows and event-wide capacity.
- Public event page and participant registration.
- Atomic ticket reservation in MongoDB to prevent overselling when requests arrive together.
- Registration ID and QR code generation.
- Optional participant and organizer email notifications through SMTP.
- Participant search, filters, pagination, CSV export and cancellation.
- QR-code/manual-code attendance check-in.
- Dashboard statistics.
- Authentication and registration rate limits, security headers, request size limit and centralized errors.

## Requirements

- Node.js 20.19 or newer (Node.js 22 LTS is recommended; Mongoose 9 requires a recent Node 20+ release).
- MongoDB Atlas or MongoDB 4.2+ (the registration capacity update uses an aggregation-pipeline update).
- Cloudinary account for image uploads (optional until image upload is used).
- SMTP credentials for email notifications (optional).

## Setup

1. Open a terminal in this `backend` folder.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env`.
4. Fill in `MONGODB_URI` and a strong `JWT_SECRET` (at least 32 characters).
5. Set `CLIENT_URL` to the frontend origin.
6. For image uploads, add Cloudinary credentials.
7. Add SMTP credentials: they are required for signup email verification and optional for event registration notifications. Set a separate random `OTP_SECRET` if possible.
8. Start the development server:

   ```bash
   npm run dev
   ```

The API runs on `http://localhost:5000` by default. `GET /` is the health check.

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | API port, default 5000 |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Random secret, minimum 32 characters |
| `CLIENT_URL` | Recommended | Frontend origin; comma-separated origins are accepted |
| `CLOUDINARY_CLOUD_NAME` | For uploads | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | For uploads | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | For uploads | Cloudinary API secret |
| `SMTP_HOST` | For email | SMTP host |
| `SMTP_PORT` | For email | SMTP port, default 587 |
| `SMTP_SECURE` | No | `true` for implicit TLS |
| `SMTP_USER` | For email | SMTP username |
| `SMTP_PASS` | For email | SMTP password |
| `EMAIL_FROM` | No | Sender address; defaults to SMTP username |
| `OTP_SECRET` | Recommended | Secret used to hash verification OTPs; falls back to `JWT_SECRET` |
| `OTP_EXPIRY_MINUTES` | No | OTP validity, default 10 minutes |
| `OTP_RESEND_COOLDOWN_SECONDS` | No | Minimum delay between OTP emails, default 60 seconds |
| `OTP_MAX_ATTEMPTS` | No | Incorrect OTP attempts allowed, default 5 |
| `OTP_MAX_RESENDS_PER_HOUR` | No | Resend limit per hour, default 5 |

Never commit `.env`. The file is ignored by Git.

## Authentication

Send the token returned by signup/login on protected requests:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

Tokens expire after seven days.

## API reference

All request and response bodies use JSON unless an endpoint says otherwise. `:id` is an event ID unless specified. Protected endpoints require a JWT.

### Authentication

| Method | Endpoint | Auth | Description |
|---|---|---:|---|
| POST | `/api/auth/signup` | No | Create pending organization and send verification OTP |
| POST | `/api/auth/verify-otp` | No | Verify email and receive JWT |
| POST | `/api/auth/resend-otp` | No | Resend email verification OTP |
| POST | `/api/auth/login` | No | Login (verified email required) |
| GET | `/api/auth/me` | Yes | Current organization |

Signup body:

```json
{
  "name": "Example Organization",
  "email": "organizer@example.com",
  "phone": "9876543210",
  "password": "strong-password"
}
```

Signup returns `requiresEmailVerification: true` and does not issue a token yet. Verify using:

```json
{ "email": "organizer@example.com", "otp": "123456" }
```

Resend using:

```json
{ "email": "organizer@example.com" }
```

A successful verification returns the JWT and organization object. OTPs expire after 10 minutes by default, allow five incorrect attempts, enforce a 60-second resend cooldown and allow five sends per hour. These values can be changed with the OTP environment variables. SMTP must be configured for signup verification.

### Events

| Method | Endpoint | Auth | Description |
|---|---|---:|---|
| POST | `/api/events` | Yes | Create draft event |
| GET | `/api/events` | Yes | List organization's events |
| GET | `/api/events/:id` | Yes | Get one owned event |
| PUT | `/api/events/:id` | Yes | Update event details |
| PATCH | `/api/events/:id/status` | Yes | Set `draft`, `published` or `cancelled` |
| DELETE | `/api/events/:id` | Yes | Delete event if it has no registration history |

Ticket configuration, landing page configuration and registration fields are intentionally changed through their own validated endpoints, not through the generic event update endpoint.

### Landing page builder

| Method | Endpoint | Auth | Description |
|---|---|---:|---|
| GET | `/api/landing-pages/:id` | Yes | Get landing page |
| PUT | `/api/landing-pages/:id` | Yes | Save landing page |
| GET | `/api/landing-pages/:id/preview` | Yes | Preview unpublished or published event |
| POST | `/api/landing-pages/:id/upload` | Yes | Upload one image; multipart field name `image` |

Supported templates: `modern`, `minimal`.

Supported sections: `hero`, `about`, `highlights`, `schedule`, `speakers`, `sponsors`, `venue`, `faq`, `contact`.

Theme fonts: Inter, Roboto, Poppins, Montserrat, Lato, Open Sans and Playfair Display. Colors must be valid 3- or 6-digit hex colors.

### Registration form builder

| Method | Endpoint | Auth | Description |
|---|---|---:|---|
| GET | `/api/forms/:id/fields` | Yes | Get registration form fields |
| PUT | `/api/forms/:id/fields` | Yes | Replace and save form fields |

Supported types: `text`, `textarea`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`.

The form must contain required name and email fields (`name` or `full_name`, or a label containing “full name” / “your name”) and an email field. Choice fields need at least two options.

Example:

```json
{
  "fields": [
    {
      "label": "Full Name",
      "name": "full_name",
      "type": "text",
      "required": true,
      "order": 0
    },
    {
      "label": "Email",
      "name": "email",
      "type": "email",
      "required": true,
      "order": 1
    },
    {
      "label": "City",
      "name": "city",
      "type": "dropdown",
      "required": true,
      "options": ["Patna", "Delhi"],
      "order": 2
    }
  ]
}
```

### Tickets and capacity

| Method | Endpoint | Auth | Description |
|---|---|---:|---|
| GET | `/api/tickets/:id` | Yes | Get ticket categories and availability |
| PUT | `/api/tickets/:id` | Yes | Save ticket categories and registration settings |

Body:

```json
{
  "tickets": [
    {
      "name": "General Admission",
      "description": "Free entry",
      "price": 0,
      "quantity": 100,
      "isActive": true
    }
  ],
  "registrationSettings": {
    "isOpen": true,
    "startDate": "2027-01-01T00:00:00.000Z",
    "endDate": "2027-02-01T00:00:00.000Z",
    "maxRegistrations": 100
  }
}
```

Showtime currently implements free ticket registration; paid payment collection is not included. Ticket category quantities cannot be reduced below tickets already sold, sold categories cannot be removed, and event capacity cannot be reduced below existing registrations.

### Public event and registration

| Method | Endpoint | Auth | Description |
|---|---|---:|---|
| GET | `/api/public/events/:slug` | No | Get published public event |
| POST | `/api/public/events/:slug/register` | No | Register an attendee |

Registration body:

```json
{
  "ticketCategoryId": "TICKET_CATEGORY_OBJECT_ID",
  "answers": {
    "full_name": "Aarav Kumar",
    "email": "aarav@example.com",
    "city": "Patna"
  }
}
```

The `answers` keys must match the configured form field names. Required fields, data types, email/phone formats and choice values are validated on the server.

Successful registration returns a registration code and QR code data URL. The attendee email and organizer contact email receive notifications only when SMTP is configured.

Capacity is reserved with a single atomic MongoDB update. This protects both ticket-category inventory and the event-wide registration limit from concurrent overselling. A unique partial index prevents duplicate active registrations for the same email and event. The registration also stores a snapshot of the form fields so later form edits do not change historical registration details.

### Participants, check-in and dashboard

| Method | Endpoint | Auth | Description |
|---|---|---:|---|
| GET | `/api/registrations/participants` | Yes | Search/list participants |
| GET | `/api/registrations/participants/export` | Yes | Export participant CSV |
| GET | `/api/registrations/code/:code` | Yes | Get registration by code |
| PATCH | `/api/registrations/:id/cancel` | Yes | Cancel confirmed registration and restore capacity |
| POST | `/api/registrations/check-in` | Yes | Check in using registration code |
| GET | `/api/dashboard/stats` | Yes | Dashboard summary and recent activity |

Participant list query parameters:

- `page` (default 1)
- `limit` (default 20, maximum 100)
- `search` (name, email or registration code)
- `eventId`
- `status` (`confirmed` or `cancelled`)
- `checkedIn` (`true` or `false`)

CSV export accepts `eventId` and `status`. Export is capped at 10,000 rows per request.

Check-in body:

```json
{
  "registrationCode": "SHOW-ABC1234567"
}
```

A confirmed ticket can only be checked in once. Check-in is scoped to the logged-in organization.

## Tests and checks

Run syntax checks:

```bash
npm run check
```

Run unit tests:

```bash
npm test
```

The tests cover registration field configuration, landing page validation and participant answer validation. They do not replace a live integration test against MongoDB, Cloudinary or an SMTP provider.

## Suggested manual test flow

1. Sign up an organization and save the JWT.
2. Create an event.
3. Add landing page content and form fields.
4. Add one or more free ticket categories.
5. Publish the event.
6. Open `GET /api/public/events/:slug` without a token.
7. Register with the public endpoint.
8. Confirm the returned registration code and QR code.
9. Check participant list, CSV export and dashboard.
10. Check in using the registration code.
11. Try registering again with the same email and verify it is rejected.
12. Try registering after capacity is reached and verify it is rejected.

## Important implementation notes

- All organization-owned event, ticket, participant, registration and dashboard queries are scoped to the authenticated organization.
- Public event endpoints expose only published events.
- Event deletion is blocked when registrations exist, preserving attendee history.
- The system supports free tickets only; no payment gateway is configured.
- Cloudinary and SMTP are optional integrations and require the organization's own credentials.
