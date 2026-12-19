# Hospital API

## Setup
1. Copy `.env.example` to `.env` and configure MongoDB and a strong JWT secret.
2. From the repository root run `npm install`.
3. Run `npm run dev:server`.

API runs at `http://localhost:4100`; health check: `GET /api/health`.

## Initial admin
Create the first admin through a trusted, one-time provisioning script or a protected deployment process. Public self-registration is intentionally not enabled. Never hard-code credentials or expose an admin-creation endpoint in production.

## API
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/patients` (admin/doctor/staff)
- `POST /api/patients` (admin/staff)
- `GET /api/patients/:id` (admin/doctor/staff)
- `PATCH /api/patients/:id` (admin/staff)
- `GET /api/appointments` (admin/doctor/staff; doctors see their own)
- `POST /api/appointments` (admin/staff)
- `PATCH /api/appointments/:id/status` (admin/doctor/staff)

This is a development foundation, not a certified clinical system. Add audit trails, encryption/key management, consent and retention workflows, backup/restore testing, stricter patient-level authorization, and applicable local legal/compliance review before real patient data is used.
