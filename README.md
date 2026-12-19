# Hospital Management System

A full-stack hospital operations platform built with React, Vite, Node.js, Express and MongoDB.

## Repository structure
- `client/` — responsive React frontend with role-based workspaces
- `server/` — Express REST API, Mongoose models, JWT authentication and role-based authorization
- `docs/API.md` — endpoint reference
- `server/test/` — model validation tests

## Implemented foundations
- Admin, doctor, staff and patient account roles
- JWT sign-in and current-user endpoint
- Admin user provisioning and dashboard counts
- Linked patient profile creation for patient accounts
- Patient directory, registration, search and patient self-profile
- Appointment booking, doctor schedule conflict checks and appointment status workflow
- Department and doctor directories
- Admissions and discharge
- Prescriptions and patient prescription access
- Laboratory orders and result updates
- Pharmacy medicine inventory and stock adjustment
- Invoice creation and payment recording
- Audit logging for selected clinical and financial operations
- Responsive role-based frontend navigation and forms
- GitHub Actions CI workflow and model validation tests

## Run locally
1. Install Node.js 20 or newer and MongoDB (local or Atlas).
2. Copy `server/.env.example` to `server/.env`. Configure `MONGODB_URI` and a strong random `JWT_ACCESS_SECRET`.
3. From the repository root run `npm install`.
4. Create the first admin as described in [server setup](server/README.md).
5. Run `npm run dev` and open `http://localhost:5173`.

## Verification
- `npm test` — backend model validation tests
- `npm run build` — frontend production build

## Security status
This is an active development project, not a certified clinical system. Do not use real patient data yet. Before production, complete security review, granular patient consent and access controls, comprehensive audit logging, encryption/key management, session lifecycle hardening, backup/restore testing, monitoring, payment-provider integration, and applicable healthcare privacy/legal compliance.
