import { Router } from "express";
import { z } from "zod";
import Appointment from "../models/Appointment.js";
import Patient from "../models/Patient.js";
import User from "../models/User.js";
import { authenticate, allowRoles } from "../middleware/auth.js";

const router = Router();
router.use(authenticate);

router.get("/", allowRoles("admin", "doctor", "staff", "patient"), async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === "doctor") filter.doctor = req.user._id;
    if (req.user.role === "patient") {
      const profile = await Patient.findOne({ user: req.user._id });
      if (!profile) return res.json({ items: [] });
      filter.patient = profile._id;
    }
    const items = await Appointment.find(filter).populate("patient", "patientNumber fullName phone").populate("doctor", "name specialty").sort({ scheduledAt: 1 }).limit(200);
    res.json({ items });
  } catch (error) { next(error); }
});

router.post("/", allowRoles("admin", "staff", "patient"), async (req, res, next) => {
  try {
    const schema = z.object({
      patient: z.string().optional(),
      doctor: z.string().min(1),
      scheduledAt: z.coerce.date(),
      durationMinutes: z.coerce.number().int().min(5).max(240).optional(),
      reason: z.string().max(1000).optional()
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid appointment details", errors: parsed.error.flatten() });
    if (parsed.data.scheduledAt <= new Date()) return res.status(400).json({ message: "Appointment must be scheduled in the future" });
    const patientId = req.user.role === "patient"
      ? (await Patient.findOne({ user: req.user._id }))?._id
      : parsed.data.patient;
    if (!patientId) return res.status(404).json({ message: "Patient profile not found. Contact reception." });
    const [patient, doctor] = await Promise.all([
      Patient.findById(patientId),
      User.findOne({ _id: parsed.data.doctor, role: "doctor", isActive: true })
    ]);
    if (!patient || !doctor) return res.status(400).json({ message: "Select an existing patient and active doctor" });
    const durationMinutes = parsed.data.durationMinutes || 30;
    const slotEnd = new Date(parsed.data.scheduledAt.getTime() + durationMinutes * 60000);
    const conflict = await Appointment.exists({
      doctor: doctor._id,
      status: { $in: ["scheduled", "checked_in", "in_consultation"] },
      scheduledAt: { $gte: parsed.data.scheduledAt, $lt: slotEnd }
    });
    if (conflict) return res.status(409).json({ message: "Doctor already has an appointment in this time slot" });
    const appointment = await Appointment.create({
      patient: patient._id, doctor: doctor._id, scheduledAt: parsed.data.scheduledAt,
      durationMinutes, reason: parsed.data.reason, createdBy: req.user._id
    });
    res.status(201).json({ appointment });
  } catch (error) { next(error); }
});

router.patch("/:id/status", allowRoles("admin", "doctor", "staff"), async (req, res, next) => {
  try {
    const status = z.enum(["scheduled", "checked_in", "in_consultation", "completed", "cancelled", "no_show"]).safeParse(req.body.status);
    if (!status.success) return res.status(400).json({ message: "Invalid appointment status" });
    const filter = { _id: req.params.id };
    if (req.user.role === "doctor") filter.doctor = req.user._id;
    const appointment = await Appointment.findOneAndUpdate(filter, { status: status.data }, { new: true, runValidators: true });
    if (!appointment) return res.status(404).json({ message: "Appointment not found" });
    res.json({ appointment });
  } catch (error) { next(error); }
});

export default router;
