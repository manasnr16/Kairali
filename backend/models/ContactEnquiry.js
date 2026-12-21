import mongoose from "mongoose";

// Messages sent through the public "Get in Touch" form. Not to be confused
// with ContactRequest, which is a member asking for another member's details.
const contactEnquirySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    message: { type: String, required: true },
    status: { type: String, enum: ["new", "handled"], default: "new", index: true },
    // Hash of sender + message + day; the unique index makes a double submit
    // impossible even when two requests arrive at the same moment.
    dedupeKey: { type: String, required: true, unique: true, select: false },
  },
  { timestamps: true }
);

export default mongoose.model("ContactEnquiry", contactEnquirySchema);
