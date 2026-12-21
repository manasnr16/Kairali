import mongoose from "mongoose";

// Marks a biodata as premium. Only a reference: personal details are read from
// the biodata itself. Older documents also hold a full copy of it, which nothing
// reads; scripts/removeDuplicatePersonalData.js removes those copies.
const premiumMemberSchema = new mongoose.Schema(
  {
    bioId: { type: Number },
    email: { type: String }, // only on older documents
    // No payment gateway is wired up yet (see CheckoutPage), so plan tiers are
    // assigned by the admin at approval time rather than chosen at checkout.
    planType: {
      type: String,
      enum: ["Basic", "Gold", "Platinum"],
      default: "Basic",
    },
  },
  { timestamps: true, strict: false }
);

export default mongoose.model("PremiumMember", premiumMemberSchema);
