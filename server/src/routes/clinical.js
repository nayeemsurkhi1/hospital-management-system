import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { authenticate, allowRoles } from "../middleware/auth.js";
import Patient from "../models/Patient.js";
import User from "../models/User.js";
import Appointment from "../models/Appointment.js";

const router = Router();
router.use(authenticate);
const { Schema } = mongoose;

const Department = mongoose.models.Department || mongoose.model("Department", new Schema({
  name: { type: String, required: true, unique: true, trim: true },
  code: { type: String, required: true, unique: true, uppercase: true },
  description: String, isActive: { type: Boolean, default: true }
}, { timestamps: true }));

const Admission = mongoose.models.Admission || mongoose.model("Admission", new Schema({
  patient: { type: Schema.Types.ObjectId, ref: "Patient", required: true },
  admissionNumber: { type: String, unique: true, index: true },
  ward: { type: String, required: true }, bedNumber: { type: String, required: true },
  admittedAt: { type: Date, default: Date.now }, dischargedAt: Date,
  status: { type: String, enum: ["admitted", "discharged", "transferred"], default: "admitted" },
  notes: String
}, { timestamps: true }));

const Prescription = mongoose.models.Prescription || mongoose.model("Prescription", new Schema({
  patient: { type: Schema.Types.ObjectId, ref: "Patient", required: true },
  doctor: { type: Schema.Types.ObjectId, ref: "User", required: true },
  appointment: { type: Schema.Types.ObjectId, ref: "Appointment" },
  diagnosis: { type: String, required: true, maxlength: 2000 },
  medicines: [{ name: { type: String, required: true }, dosage: String, frequency: String, duration: String, instructions: String }],
  notes: String, issuedAt: { type: Date, default: Date.now }
}, { timestamps: true }));

const LabOrder = mongoose.models.LabOrder || mongoose.model("LabOrder", new Schema({
  patient: { type: Schema.Types.ObjectId, ref: "Patient", required: true },
  orderedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  testName: { type: String, required: true, trim: true },
  priority: { type: String, enum: ["routine", "urgent", "stat"], default: "routine" },
  status: { type: String, enum: ["requested", "collected", "processing", "completed", "cancelled"], default: "requested" },
  result: String, resultNotes: String, resultAt: Date
}, { timestamps: true }));

const Medicine = mongoose.models.Medicine || mongoose.model("Medicine", new Schema({
  name: { type: String, required: true, trim: true },
  sku: { type: String, required: true, unique: true, uppercase: true },
  category: String, strength: String, unit: { type: String, default: "unit" },
  stock: { type: Number, default: 0, min: 0 }, reorderLevel: { type: Number, default: 10, min: 0 },
  unitPrice: { type: Number, default: 0, min: 0 }, expiryDate: Date, isActive: { type: Boolean, default: true }
}, { timestamps: true }));

const Invoice = mongoose.models.Invoice || mongoose.model("Invoice", new Schema({
  patient: { type: Schema.Types.ObjectId, ref: "Patient", required: true },
  invoiceNumber: { type: String, unique: true, index: true },
  items: [{ description: String, quantity: { type: Number, min: 1 }, unitPrice: { type: Number, min: 0 } }],
  subtotal: { type: Number, min: 0, required: true },
  discount: { type: Number, min: 0, default: 0 },
  tax: { type: Number, min: 0, default: 0 },
  total: { type: Number, min: 0, required: true },
  amountPaid: { type: Number, min: 0, default: 0 },
  status: { type: String, enum: ["unpaid", "partially_paid", "paid", "cancelled"], default: "unpaid" },
  dueDate: Date
}, { timestamps: true }));

const AuditLog = mongoose.models.AuditLog || mongoose.model("AuditLog", new Schema({
  actor: { type: Schema.Types.ObjectId, ref: "User", required: true },
  action: { type: String, required: true },
  resource: String, resourceId: String, metadata: Schema.Types.Mixed,
  ipAddress: String
}, { timestamps: true }));

async function audit(req, action, resource, resourceId, metadata = {}) {
  await AuditLog.create({ actor: req.user._id, action, resource, resourceId: String(resourceId || ""), metadata, ipAddress: req.ip });
}

router.get("/departments", async (_req, res, next) => {
  try { res.json({ items: await Department.find({ isActive: true }).sort({ name: 1 }).lean() }); }
  catch (e) { next(e); }
});
router.post("/departments", allowRoles("admin"), async (req, res, next) => {
  try {
    const p = z.object({ name: z.string().min(2).max(100), code: z.string().min(2).max(12), description: z.string().max(500).optional() }).safeParse(req.body);
    if (!p.success) return res.status(400).json({ message: "Invalid department details" });
    const item = await Department.create(p.data); await audit(req, "create", "department", item._id);
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

router.get("/doctors", async (_req, res, next) => {
  try {
    const items = await User.find({ role: "doctor", isActive: true }).select("name email phone specialty").sort({ name: 1 }).lean();
    res.json({ items });
  } catch (e) { next(e); }
});

router.get("/admissions", allowRoles("admin", "doctor", "staff"), async (_req, res, next) => {
  try { res.json({ items: await Admission.find().populate("patient", "patientNumber fullName").sort({ admittedAt: -1 }).limit(300).lean() }); }
  catch (e) { next(e); }
});
router.post("/admissions", allowRoles("admin", "staff"), async (req, res, next) => {
  try {
    const p = z.object({ patient: z.string(), ward: z.string().min(1), bedNumber: z.string().min(1), notes: z.string().max(1000).optional() }).safeParse(req.body);
    if (!p.success) return res.status(400).json({ message: "Invalid admission details" });
    if (!await Patient.exists({ _id: p.data.patient })) return res.status(404).json({ message: "Patient not found" });
    if (await Admission.exists({ ward: p.data.ward, bedNumber: p.data.bedNumber, status: "admitted" })) return res.status(409).json({ message: "Bed is already occupied" });
    const count = await Admission.countDocuments();
    const item = await Admission.create({ ...p.data, admissionNumber: `ADM-${String(count + 1).padStart(6, "0")}` });
    await audit(req, "admit", "admission", item._id);
    res.status(201).json({ item });
  } catch (e) { next(e); }
});
router.patch("/admissions/:id/discharge", allowRoles("admin", "doctor", "staff"), async (req, res, next) => {
  try {
    const item = await Admission.findOneAndUpdate({ _id: req.params.id, status: "admitted" }, { status: "discharged", dischargedAt: new Date() }, { new: true });
    if (!item) return res.status(404).json({ message: "Active admission not found" });
    await audit(req, "discharge", "admission", item._id);
    res.json({ item });
  } catch (e) { next(e); }
});

router.get("/prescriptions", allowRoles("admin", "doctor", "staff", "patient"), async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === "doctor") filter.doctor = req.user._id;
    if (req.user.role === "patient") {
      const profile = await Patient.findOne({ user: req.user._id });
      if (!profile) return res.json({ items: [] });
      filter.patient = profile._id;
    }
    res.json({ items: await Prescription.find(filter).populate("patient", "patientNumber fullName").populate("doctor", "name").sort({ issuedAt: -1 }).limit(300).lean() });
  } catch (e) { next(e); }
});
router.post("/prescriptions", allowRoles("admin", "doctor"), async (req, res, next) => {
  try {
    const p = z.object({ patient: z.string(), diagnosis: z.string().min(2).max(2000), medicines: z.array(z.object({ name: z.string().min(1), dosage: z.string().optional(), frequency: z.string().optional(), duration: z.string().optional(), instructions: z.string().optional() })).min(1).max(30), notes: z.string().max(2000).optional() }).safeParse(req.body);
    if (!p.success) return res.status(400).json({ message: "Invalid prescription details" });
    if (!await Patient.exists({ _id: p.data.patient })) return res.status(404).json({ message: "Patient not found" });
    if (req.user.role === "doctor" && !await Appointment.exists({ doctor: req.user._id, patient: p.data.patient })) return res.status(403).json({ message: "You can only prescribe for patients assigned to you" });
    const item = await Prescription.create({ ...p.data, doctor: req.user._id });
    await audit(req, "create", "prescription", item._id);
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

router.get("/lab-orders", allowRoles("admin", "doctor", "staff"), async (req, res, next) => {
  try {
    const filter = req.user.role === "doctor" ? { orderedBy: req.user._id } : {};
    res.json({ items: await LabOrder.find(filter).populate("patient", "patientNumber fullName").populate("orderedBy", "name").sort({ createdAt: -1 }).limit(300).lean() });
  } catch (e) { next(e); }
});
router.post("/lab-orders", allowRoles("admin", "doctor"), async (req, res, next) => {
  try {
    const p = z.object({ patient: z.string(), testName: z.string().min(2).max(150), priority: z.enum(["routine", "urgent", "stat"]).optional() }).safeParse(req.body);
    if (!p.success) return res.status(400).json({ message: "Invalid lab order" });
    if (!await Patient.exists({ _id: p.data.patient })) return res.status(404).json({ message: "Patient not found" });
    if (req.user.role === "doctor" && !await Appointment.exists({ doctor: req.user._id, patient: p.data.patient })) return res.status(403).json({ message: "You can only order tests for patients assigned to you" });
    const item = await LabOrder.create({ ...p.data, orderedBy: req.user._id });
    await audit(req, "create", "lab_order", item._id);
    res.status(201).json({ item });
  } catch (e) { next(e); }
});
router.patch("/lab-orders/:id/result", allowRoles("admin", "staff"), async (req, res, next) => {
  try {
    const p = z.object({ status: z.enum(["collected", "processing", "completed"]), result: z.string().max(5000).optional(), resultNotes: z.string().max(2000).optional() }).safeParse(req.body);
    if (!p.success) return res.status(400).json({ message: "Invalid lab result update" });
    const update = { ...p.data };
    if (p.data.status === "completed") update.resultAt = new Date();
    const item = await LabOrder.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ message: "Lab order not found" });
    await audit(req, "update_result", "lab_order", item._id);
    res.json({ item });
  } catch (e) { next(e); }
});

router.get("/medicines", allowRoles("admin", "doctor", "staff"), async (_req, res, next) => {
  try { res.json({ items: await Medicine.find({ isActive: true }).sort({ name: 1 }).lean() }); }
  catch (e) { next(e); }
});
router.post("/medicines", allowRoles("admin", "staff"), async (req, res, next) => {
  try {
    const p = z.object({ name: z.string().min(2).max(150), sku: z.string().min(2).max(30), category: z.string().optional(), strength: z.string().optional(), unit: z.string().optional(), stock: z.number().int().min(0), reorderLevel: z.number().int().min(0).optional(), unitPrice: z.number().min(0), expiryDate: z.coerce.date().optional() }).safeParse(req.body);
    if (!p.success) return res.status(400).json({ message: "Invalid medicine details" });
    const item = await Medicine.create(p.data); await audit(req, "create", "medicine", item._id);
    res.status(201).json({ item });
  } catch (e) { next(e); }
});
router.patch("/medicines/:id/stock", allowRoles("admin", "staff"), async (req, res, next) => {
  try {
    const p = z.object({ change: z.number().int().refine(v => v !== 0) }).safeParse(req.body);
    if (!p.success) return res.status(400).json({ message: "Stock change must be a non-zero integer" });
    const item = await Medicine.findOneAndUpdate({ _id: req.params.id, stock: { $gte: Math.max(0, -p.data.change) } }, { $inc: { stock: p.data.change } }, { new: true });
    if (!item) return res.status(400).json({ message: "Medicine not found or stock would become negative" });
    await audit(req, "adjust_stock", "medicine", item._id, { change: p.data.change });
    res.json({ item });
  } catch (e) { next(e); }
});

router.get("/invoices", allowRoles("admin", "staff"), async (_req, res, next) => {
  try { res.json({ items: await Invoice.find().populate("patient", "patientNumber fullName").sort({ createdAt: -1 }).limit(300).lean() }); }
  catch (e) { next(e); }
});
router.post("/invoices", allowRoles("admin", "staff"), async (req, res, next) => {
  try {
    const p = z.object({ patient: z.string(), items: z.array(z.object({ description: z.string().min(1), quantity: z.number().int().min(1), unitPrice: z.number().min(0) })).min(1), discount: z.number().min(0).optional(), tax: z.number().min(0).optional(), dueDate: z.coerce.date().optional() }).safeParse(req.body);
    if (!p.success) return res.status(400).json({ message: "Invalid invoice details" });
    if (!await Patient.exists({ _id: p.data.patient })) return res.status(404).json({ message: "Patient not found" });
    const subtotal = p.data.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
    const discount = p.data.discount || 0, tax = p.data.tax || 0;
    if (discount > subtotal) return res.status(400).json({ message: "Discount cannot exceed subtotal" });
    const count = await Invoice.countDocuments();
    const item = await Invoice.create({ ...p.data, subtotal, total: Math.max(0, subtotal - discount + tax), invoiceNumber: `INV-${String(count + 1).padStart(6, "0")}` });
    await audit(req, "create", "invoice", item._id);
    res.status(201).json({ item });
  } catch (e) { next(e); }
});
router.post("/invoices/:id/payments", allowRoles("admin", "staff"), async (req, res, next) => {
  try {
    const p = z.object({ amount: z.number().positive(), method: z.enum(["cash", "card", "upi", "bank_transfer"]).optional(), reference: z.string().max(100).optional() }).safeParse(req.body);
    if (!p.success) return res.status(400).json({ message: "Invalid payment" });
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });
    if (invoice.status === "cancelled" || invoice.amountPaid + p.data.amount > invoice.total) return res.status(400).json({ message: "Payment exceeds outstanding balance or invoice is cancelled" });
    invoice.amountPaid += p.data.amount;
    invoice.status = invoice.amountPaid === invoice.total ? "paid" : "partially_paid";
    await invoice.save(); await audit(req, "record_payment", "invoice", invoice._id, { amount: p.data.amount, method: p.data.method });
    res.json({ item: invoice });
  } catch (e) { next(e); }
});

router.get("/audit-logs", allowRoles("admin"), async (req, res, next) => {
  try { res.json({ items: await AuditLog.find().populate("actor", "name email role").sort({ createdAt: -1 }).limit(500).lean() }); }
  catch (e) { next(e); }
});

export default router;
