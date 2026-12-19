import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true, index: true },
  doctor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  scheduledAt: { type: Date, required: true, index: true },
  durationMinutes: { type: Number, default: 30, min: 5, max: 240 },
  reason: { type: String, trim: true, maxlength: 1000 },
  status: { type: String, enum: ["scheduled", "checked_in", "in_consultation", "completed", "cancelled", "no_show"], default: "scheduled", index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
}, { timestamps: true });

export default mongoose.model("Appointment", appointmentSchema);
