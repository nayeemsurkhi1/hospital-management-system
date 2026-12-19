# Hospital Management System

A full-stack hospital operations application using React + Vite, Node.js, Express and MongoDB.

## Repository structure
- `client/` — React frontend and responsive dashboard
- `server/` — Express REST API, Mongoose models, JWT authentication and role-based authorization

## Implemented foundation
- JWT login and current-user endpoint
- Role-aware API middleware (admin, doctor, staff, patient)
- Patient registration, listing, search, details and updates
- Appointment creation, listing and status updates
- Responsive dashboard shell and patient registration UI

## Planned modules
Dedicated patient and doctor portals, staff directory, departments, OPD/IPD, bed management, prescriptions, EMR, laboratory, pharmacy/inventory, billing, insurance, discharge summaries, notifications, analytics and audit trails.

## Run locally
1. Install Node.js 20 or newer and MongoDB (local or Atlas).
2. Copy `server/.env.example` to `server/.env` and set a strong unique `JWT_ACCESS_SECRET` and your `MONGODB_URI`.
3. From the repository root run `npm install`.
4. Start both applications with `npm run dev`.
5. Open `http://localhost:5173`; API health check is `http://localhost:4100/api/health`.

The first admin account must be provisioned through a trusted one-time process. Public self-registration and default credentials are intentionally not provided.

## Safety and deployment
This repository is an early development foundation, not a certified clinical system. Do not enter real patient information yet. Before production, implement and independently review patient-level access controls, audit logging, encryption and key management, consent/retention workflows, backup and restore, secure session lifecycle, monitoring, and applicable healthcare privacy/legal requirements.
