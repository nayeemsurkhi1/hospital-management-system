# Hospital API

## Setup
1. Copy `.env.example` to `.env` inside the `server` directory.
2. Set `MONGODB_URI` and a unique random `JWT_ACCESS_SECRET` (at least 32 random bytes).
3. From the repository root run `npm install`.
4. Start both apps with `npm run dev`, or only the API with `npm run dev:server`.

API: `http://localhost:4100`; health check: `GET /api/health`.

## Create the first administrator
Add these values to `server/.env` temporarily:
`ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` (at least 16 characters).
Then run `npm --workspace server run create-admin`. The script refuses to overwrite an existing account. Remove the temporary admin password from the environment after provisioning.

Administrators can provision doctor, staff and patient accounts through `POST /api/admin/users`. Creating a patient account automatically creates and links its patient profile. Doctor accounts can include specialty and license number.

## Main API groups
See [API reference](../docs/API.md).
- Authentication and current user
- Admin dashboard and user management
- Patient directory and patient self-service profile
- Appointment scheduling and patient self-booking
- Departments and doctor directory
- Admissions and discharge
- Prescriptions
- Laboratory orders and results
- Pharmacy inventory and stock adjustments
- Invoices and payment recording
- Audit log records for selected clinical/financial actions

## Tests
Run `npm test` from the repository root. Model validation tests run without a database.

## Important
This is an early development foundation, not a certified clinical system. Do not enter real patient information yet. Before production, implement and independently review comprehensive patient-consent and patient-level authorization, audit logging for every sensitive read/write, encryption and key management, secure refresh-token/session lifecycle, backup and restore, monitoring, payment-provider integration, and applicable healthcare privacy/legal requirements.
