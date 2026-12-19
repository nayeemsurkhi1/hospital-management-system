import mongoose from "mongoose";

const patientSchema = new mongoose.Schema({
  patientNumber: { type: String, unique: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  fullName: { type: String, required: true, trim: true },
  dateOfBirth: Date,
  gender: { type: String, enum: ["female", "male", "other", "prefer_not_to_say"] },
  phone: String,
  email: String,
  bloodGroup: String,
  address: String,
  allergies: [String],
  emergencyContact: { name: String, relationship: String, phone: String },
  notes: { type: String, maxlength: 2000 }
}, { timestamps: true });

patientSchema.pre("validate", async function () {
  if (!this.patientNumber) {
    const count = await mongoose.model("Patient").countDocuments();
    this.patientNumber = `PT-${String(count + 1).padStart(6, "0")}`;
  }
});

export default mongoose.model("Patient", patientSchema);
