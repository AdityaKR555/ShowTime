# API Quick Reference

Protected endpoints require `Authorization: Bearer <token>`.

| Area | Method | Endpoint |
|---|---|---|
| Auth | POST | `/api/auth/signup` |
| Auth | POST | `/api/auth/verify-otp` |
| Auth | POST | `/api/auth/resend-otp` |
| Auth | POST | `/api/auth/login` |
| Auth | GET | `/api/auth/me` |
| Events | POST | `/api/events` |
| Events | GET | `/api/events` |
| Events | GET | `/api/events/:id` |
| Events | PUT | `/api/events/:id` |
| Events | PATCH | `/api/events/:id/status` |
| Events | DELETE | `/api/events/:id` |
| Landing page | GET | `/api/landing-pages/:id` |
| Landing page | PUT | `/api/landing-pages/:id` |
| Landing page | GET | `/api/landing-pages/:id/preview` |
| Landing page | POST | `/api/landing-pages/:id/upload` |
| Forms | GET | `/api/forms/:id/fields` |
| Forms | PUT | `/api/forms/:id/fields` |
| Tickets | GET | `/api/tickets/:id` |
| Tickets | PUT | `/api/tickets/:id` |
| Public event | GET | `/api/public/events/:slug` |
| Public registration | POST | `/api/public/events/:slug/register` |
| Participants | GET | `/api/registrations/participants` |
| CSV export | GET | `/api/registrations/participants/export` |
| Registration detail | GET | `/api/registrations/code/:code` |
| Cancel registration | PATCH | `/api/registrations/:id/cancel` |
| Check-in | POST | `/api/registrations/check-in` |
| Dashboard | GET | `/api/dashboard/stats` |

See the root README for request bodies, environment setup and manual test flow.
