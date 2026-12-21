import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String },
    email: { type: String, required: true, unique: true },
    // Firebase account this record belongs to; filled in on first use for
    // records created before it existed.
    firebaseUid: { type: String, select: false },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    isPremium: { type: Boolean, default: false },
    premiumRequest: { type: Boolean, default: false },
    premiumPlan: { type: String, enum: ["Basic", "Gold", "Platinum", null], default: null },
    bioId: { type: Number, default: null },
    // Mobile number in E.164 form ("+919876543210"). Members can log in with
    // it instead of their email. Absent on older accounts until they add one.
    phone: { type: String },
  },
  { timestamps: true, strict: false }
);

// One account per number; accounts without a number are not indexed.
userSchema.index({ phone: 1 }, { unique: true, partialFilterExpression: { phone: { $type: "string" } } });

export default mongoose.model("User", userSchema);
