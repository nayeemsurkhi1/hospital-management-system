# API reference

All endpoints except `GET /api/health` and `POST /api/auth/login` require a bearer access token.

## Authentication
- `POST /api/auth/login` — email and password
- `GET /api/auth/me` — current account

## Administration (admin)
- `GET /api/admin/dashboard`
- `GET /api/admin/users`
- `POST /api/admin/users` — provision admin, doctor, staff or patient account
- `PATCH /api/admin/users/:id`
- `GET /api/clinical/audit-logs`

## Patients
- `GET /api/patients` — admin, doctor and staff
- `GET /api/patients/me` — linked patient account
- `POST /api/patients` — admin and staff
- `GET /api/patients/:id`
- `PATCH /api/patients/:id` — admin and staff

## Appointments
- `GET /api/appointments` — scoped to the signed-in doctor or patient where applicable
- `POST /api/appointments` — admin, staff and patient self-booking
- `PATCH /api/appointments/:id/status` — admin, staff and assigned doctor

## Clinical operations
- `GET|POST /api/clinical/departments` — create is admin-only
- `GET /api/clinical/doctors`
- `GET|POST /api/clinical/admissions`; `PATCH /api/clinical/admissions/:id/discharge`
- `GET|POST /api/clinical/prescriptions`
- `GET|POST /api/clinical/lab-orders`; `PATCH /api/clinical/lab-orders/:id/result`
- `GET|POST /api/clinical/medicines`; `PATCH /api/clinical/medicines/:id/stock`
- `GET|POST /api/clinical/invoices`; `POST /api/clinical/invoices/:id/payments`

## Staff
- `GET /api/staff` — admin-only staff directory

The API currently exposes the first operational workflows. It is not yet a complete hospital information system: additional validation, workflow states, granular patient-consent checks, payment-provider integration, reporting and comprehensive automated integration tests remain necessary.
