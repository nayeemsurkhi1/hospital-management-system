import { Router } from "express";
import { z } from "zod";
import Patient from "../models/Patient.js";
import Appointment from "../models/Appointment.js";
import { authenticate, allowRoles } from "../middleware/auth.js";

const router = Router();
router.use(authenticate);

const patientInput = z.object({
  fullName: z.string().trim().min(2).max(120),
  dateOfBirth: z.coerce.date().optional(),
  gender: z.enum(["female", "male", "other", "prefer_not_to_say"]).optional(),
  phone: z.string().max(30).optional(),
  email: z.string().email().optional().or(z.literal("")),
  bloodGroup: z.string().max(5).optional(),
  address: z.string().max(500).optional()
});

router.get("/me", allowRoles("patient"), async (req, res, next) => {
  try {
    const patient = await Patient.findOne({ user: req.user._id });
    if (!patient) return res.status(404).json({ message: "Patient profile is not linked to this account. Contact reception." });
    res.json({ patient });
  } catch (error) { next(error); }
});

router.get("/", allowRoles("admin", "doctor", "staff"), async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const filter = req.query.q ? { fullName: { $regex: String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } } : {};
    if (req.user.role === "doctor") {
      const assignments = await Appointment.distinct("patient", { doctor: req.user._id });
      filter._id = { $in: assignments };
    }
    const [items, total] = await Promise.all([
      Patient.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Patient.countDocuments(filter)
    ]);
    res.json({ items, page, limit, total });
  } catch (error) { next(error); }
});

router.post("/", allowRoles("admin", "staff"), async (req, res, next) => {
  try {
    const parsed = patientInput.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid patient details", errors: parsed.error.flatten() });
    const patient = await Patient.create(parsed.data);
    res.status(201).json({ patient });
  } catch (error) { next(error); }
});

router.get("/:id", allowRoles("admin", "doctor", "staff"), async (req, res, next) => {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) return res.status(404).json({ message: "Patient not found" });
    if (req.user.role === "doctor" && !await Appointment.exists({ doctor: req.user._id, patient: patient._id })) return res.status(404).json({ message: "Patient not found" });
    res.json({ patient });
  } catch (error) { next(error); }
});

router.patch("/:id", allowRoles("admin", "staff"), async (req, res, next) => {
  try {
    const parsed = patientInput.partial().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid patient details" });
    const patient = await Patient.findByIdAndUpdate(req.params.id, parsed.data, { new: true, runValidators: true });
    if (!patient) return res.status(404).json({ message: "Patient not found" });
    res.json({ patient });
  } catch (error) { next(error); }
});

export default router;
