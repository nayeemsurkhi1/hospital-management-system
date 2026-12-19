import { Router } from "express";
import User from "../models/User.js";
import { authenticate, allowRoles } from "../middleware/auth.js";

const router = Router();
router.use(authenticate, allowRoles("admin"));
router.get("/", async (_req, res, next) => {
  try {
    const items = await User.find({ role: "staff" }).select("name email phone isActive createdAt").sort({ name: 1 }).lean();
    res.json({ items });
  } catch (e) { next(e); }
});
export default router;
