import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["admin", "doctor", "staff", "patient"], default: "patient", index: true },
  phone: { type: String, trim: true },
  specialty: { type: String, trim: true },
  department: { type: mongoose.Schema.Types.ObjectId, ref: "Department" },
  licenseNumber: { type: String, trim: true },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

export default mongoose.model("User", userSchema);
