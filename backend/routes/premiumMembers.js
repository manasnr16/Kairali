import express from "express";
import Biodata from "../models/Biodata.js";
import PremiumMember from "../models/PremiumMember.js";
import { requireMember } from "../utils/firebaseAuth.js";
import { CARD_PROJECTION, toPublicCard } from "../utils/profileData.js";

const router = express.Router();

// GET /all-premium-members -> public cards of the premium members. Read from
// the live biodata rather than the stored snapshot, which holds contact
// details, goes stale, and ignores moderation status.
router.get("/all-premium-members", async (req, res) => {
  const members = await PremiumMember.find().select("bioId planType").lean();
  const planByBioId = new Map(members.map((m) => [m.bioId, m.planType]));

  const biodatas = await Biodata.find({
    bioId: { $in: [...planByBioId.keys()].filter((id) => id != null) },
    status: "active",
  })
    .select(CARD_PROJECTION)
    .lean();
  res.send(biodatas.map((b) => ({ ...toPublicCard(b), planType: planByBioId.get(b.bioId) })));
});

// POST /all-premium-members -> lists the logged-in member's biodata as premium,
// for members whose premium request was approved before they had a biodata.
router.post("/all-premium-members", requireMember, async (req, res) => {
  if (!req.member.isPremium) return res.status(403).json({ message: "Premium membership required" });

  const biodata = await Biodata.findOne({ email: req.auth.email }).select("bioId").lean();
  if (!biodata) return res.status(404).json({ message: "Biodata not found" });

  const { bioId } = biodata;
  if (await PremiumMember.exists({ bioId })) {
    return res.status(409).send({ message: "Already a premium member" });
  }
  const member = await PremiumMember.create({
    bioId,
    planType: req.member.premiumPlan || "Basic",
  });
  res.status(201).send(member);
});

export default router;
