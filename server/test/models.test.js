import test from "node:test";
import assert from "node:assert/strict";
import Patient from "../src/models/Patient.js";
import Appointment from "../src/models/Appointment.js";
import User from "../src/models/User.js";

test("patient requires a full name and accepts a stable patient number", async () => {
  const patient = new Patient({ fullName: "Asha Rao", patientNumber: "PT-000001" });
  await assert.doesNotReject(patient.validate());
  const invalid = new Patient({ patientNumber: "PT-000002" });
  await assert.rejects(invalid.validate());
});

test("appointment requires a patient, doctor and scheduled time", async () => {
  const valid = new Appointment({
    patient: "507f1f77bcf86cd799439011",
    doctor: "507f1f77bcf86cd799439012",
    scheduledAt: new Date("2030-01-01T10:00:00.000Z")
  });
  await assert.doesNotReject(valid.validate());
  const invalid = new Appointment({});
  await assert.rejects(invalid.validate());
});

test("user role is restricted to supported portal roles", async () => {
  const valid = new User({ name: "Admin User", email: "admin@example.test", passwordHash: "hashed", role: "admin" });
  await assert.doesNotReject(valid.validate());
  const invalid = new User({ name: "Bad Role", email: "bad@example.test", passwordHash: "hashed", role: "superuser" });
  await assert.rejects(invalid.validate());
});
