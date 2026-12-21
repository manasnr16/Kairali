import mongoose from "mongoose";

const successStorySchema = new mongoose.Schema(
  {
    selfId: { type: Number },
    partnerId: { type: Number },
    title: { type: String },
    coupleImage: { type: String },
    marriageDate: { type: String },
    rating: { type: Number },
    story: { type: String },
    // Deliberately no default: stories from before moderation have no status,
    // and those stay published.
    status: { type: String, enum: ["pending", "approved", "rejected"] },
    reviewedBy: { type: String },
    reviewedAt: { type: Date },
  },
  { timestamps: true, strict: false }
);

// What the public may see. Matches stories without a status as well.
export const PUBLIC_STORIES = { status: { $nin: ["pending", "rejected"] } };

export default mongoose.model("SuccessStory", successStorySchema);
