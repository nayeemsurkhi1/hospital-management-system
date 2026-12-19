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
    if (req.user.role === "patient") { const profile = await Patient.findOne({ user: req.user._id }); if (!profile) return res.json({ items: [] }); filter.patient = profile._id; }
    const items = await Appointment.find(filter).populate("patient", "patientNumber fullName phone").populate("doctor", "name").sort({ scheduledAt: 1 }).limit(200);
    res.json({ items });
  } catch (error) { next(error); }
});

router.post("/", allowRoles("admin", "staff", "patient"), async (req, res, next) => {
  try {
    const schema = z.object({
      patient: z.string().optional(),
      doctor: z.string().min(1),
      scheduledAt: z.coerce.date(),
      durationMinutes: z.number().int().min(5).max(240).optional(),
      reason: z.string().max(1000).optional()
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid appointment details" });
    const [patient, doctor] = await Promise.all([
      Patient.findById(parsed.data.patient),
      User.findOne({ _id: parsed.data.doctor, role: "doctor", isActive: true })
    ]);
    if (!patient || !doctor) return res.status(400).json({ message: "Select an existing patient and active doctor" });
    const appointment = await Appointment.create({ ...parsed.data, createdBy: req.user._id });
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
