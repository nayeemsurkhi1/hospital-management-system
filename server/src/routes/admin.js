import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import User from "../models/User.js";
import Patient from "../models/Patient.js";
import { authenticate, allowRoles } from "../middleware/auth.js";
import Appointment from "../models/Appointment.js";

const router = Router();
router.use(authenticate, allowRoles("admin"));

const createUserSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(12).max(128),
  role: z.enum(["admin", "doctor", "staff", "patient"]),
  phone: z.string().max(30).optional(),
  specialty: z.string().max(100).optional(),
  licenseNumber: z.string().max(80).optional(),
  department: z.string().optional()
});

router.get("/users", async (_req, res, next) => {
  try {
    const users = await User.find().select("-passwordHash").sort({ createdAt: -1 }).limit(500).lean();
    res.json({ items: users });
  } catch (error) { next(error); }
});

router.post("/users", async (req, res, next) => {
  try {
    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid user details", errors: parsed.error.flatten() });
    const { password, ...details } = parsed.data;
    const user = await User.create({ ...details, passwordHash: await bcrypt.hash(password, 12) });
    if (user.role === "patient") {
      try { await Patient.create({ user: user._id, fullName: user.name, email: user.email, phone: user.phone }); }
      catch (error) { await User.findByIdAndDelete(user._id); throw error; }
    }
    res.status(201).json({ user: { id: user.id, name: user.name, email: user.email, role: user.role, phone: user.phone, specialty: user.specialty, isActive: user.isActive } });
  } catch (error) { next(error); }
});

router.patch("/users/:id", async (req, res, next) => {
  try {
    const parsed = z.object({
      name: z.string().trim().min(2).max(120).optional(),
      phone: z.string().max(30).optional(),
      specialty: z.string().max(100).optional(),
      isActive: z.boolean().optional()
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid user update" });
    if (req.params.id === req.user.id && parsed.data.isActive === false) return res.status(400).json({ message: "You cannot deactivate your own account" });
    const user = await User.findByIdAndUpdate(req.params.id, parsed.data, { new: true, runValidators: true }).select("-passwordHash");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ user });
  } catch (error) { next(error); }
});

router.get("/dashboard", async (_req, res, next) => {
  try {
    const [users, patients, appointments, activeUsers, doctors, staff] = await Promise.all([
      User.countDocuments(), Patient.countDocuments(), Appointment.countDocuments(),
      User.countDocuments({ isActive: true }), User.countDocuments({ role: "doctor" }), User.countDocuments({ role: "staff" })
    ]);
    res.json({ totals: { users, patients, appointments, activeUsers, doctors, staff } });
  } catch (error) { next(error); }
});

export default router;
