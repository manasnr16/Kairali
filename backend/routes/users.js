import express from "express";
import User from "../models/User.js";
import Otp from "../models/Otp.js";
import PremiumMember from "../models/PremiumMember.js";
import Biodata from "../models/Biodata.js";
import ContactRequest from "../models/ContactRequest.js";
import { escapeRegex } from "../utils/biodataSearch.js";
import {
  WRONG_ACCOUNT, findUserByEmail, ownsAccount, requireFirebaseAuth, requireMember, requireOwnEmail, requireSiteAdmin,
} from "../utils/firebaseAuth.js";

const PLAN_TYPES = ["Basic", "Gold", "Platinum"];

const router = express.Router();

// GET /authusers?email=  -> single user record (used by AuthProvider to know role/premium status)
router.get("/authusers", requireFirebaseAuth, requireOwnEmail, async (req, res) => {
  const user = await findUserByEmail(req.auth.email);
  if (user && !(await ownsAccount(user, req.auth))) return res.status(403).json({ message: WRONG_ACCOUNT });
  res.json(user);
});

// GET /users?name=&role=&page=&limit=  -> paginated list (admin "Manage Users" page)
router.get("/users", requireSiteAdmin, async (req, res) => {
  const { name = "", role = "", page = 1, limit = 10 } = req.query;
  const query = {};
  if (name) query.name = { $regex: escapeRegex(name), $options: "i" };
  if (role) query.role = String(role);

  const pageNum = Math.max(parseInt(page) || 1, 1);
  const limitNum = Math.max(parseInt(limit) || 10, 1);

  const total = await User.countDocuments(query);
  const users = await User.find(query)
    .skip((pageNum - 1) * limitNum)
    .limit(limitNum)
    .sort({ createdAt: -1 });

  res.send({ users, totalPages: Math.max(Math.ceil(total / limitNum), 1) });
});

// GET /requestedpremiumuser -> users who have asked to go premium (admin "Approve Premium" page)
router.get("/requestedpremiumuser", requireSiteAdmin, async (req, res) => {
  const users = await User.find({ premiumRequest: true });
  res.send(users);
});

// POST /users -> create the user record for the signed-in Firebase account
// (idempotent by email). The address must be proven: either the provider
// vouches for it (Google sign-in) or the registration OTP was verified.
router.post("/users", requireFirebaseAuth, async (req, res) => {
  const { email, emailVerified } = req.auth;

  const existing = await findUserByEmail(email);
  if (existing) {
    if (!(await ownsAccount(existing, req.auth))) return res.status(403).json({ message: WRONG_ACCOUNT });
    return res.send(existing);
  }

  if (!emailVerified) {
    const verifiedOtp = await Otp.findOne({ email, purpose: "register", verified: true });
    if (!verifiedOtp) {
      return res.status(403).json({ message: "Please verify your email with the OTP before registering" });
    }
  }

  // Only the name comes from the client; role and premium status never do.
  const name = typeof req.body.name === "string" ? req.body.name.trim().slice(0, 100) : "";
  let user;
  try {
    user = await User.create({ email, name, firebaseUid: req.auth.uid });
  } catch (err) {
    if (err.code !== 11000) throw err;
    user = await findUserByEmail(email); // a simultaneous request created it
  }
  user = await User.findById(user._id); // without firebaseUid
  await Otp.deleteMany({ email, purpose: "register" });
  res.status(201).send(user);
});

// PATCH /make-admin/:email
router.patch("/make-admin/:email", requireSiteAdmin, async (req, res) => {
  const result = await User.updateOne(
    { email: req.params.email },
    { $set: { role: "admin" } }
  );
  res.send(result);
});

// PATCH /make-premium/:email  -> approve a premium request, assigning a plan tier
router.patch("/make-premium/:email", requireSiteAdmin, async (req, res) => {
  const planType = PLAN_TYPES.includes(req.body?.planType) ? req.body.planType : "Basic";

  const user = await User.findOneAndUpdate(
    { email: req.params.email },
    { $set: { isPremium: true, premiumRequest: false, premiumPlan: planType } },
    { returnDocument: "after" }
  );

  if (!user) return res.status(404).json({ message: "User not found" });

  if (user.bioId) {
    await PremiumMember.findOneAndUpdate(
      { bioId: user.bioId },
      { $set: { bioId: user.bioId, planType } },
      { upsert: true, returnDocument: "after" }
    );
  }

  res.send(user);
});

// PATCH /update-user-name/:email -> also updates the name shown on the
// contact requests this member has sent.
router.patch("/update-user-name/:email", requireMember, requireOwnEmail, async (req, res) => {
  const name = typeof req.body.name === "string" ? req.body.name.trim().slice(0, 100) : "";
  if (!name) return res.status(400).json({ message: "name is required" });

  const result = await User.updateOne({ _id: req.member._id }, { $set: { name } });
  await ContactRequest.updateMany({ requestEmail: req.auth.email }, { $set: { requestName: name } });
  res.send(result);
});

// PATCH /biodata/request-premium/:email -> user asks admin to make their biodata premium
router.patch("/biodata/request-premium/:email", requireMember, requireOwnEmail, async (req, res) => {
  const biodata = await Biodata.findOne({ email: req.auth.email }).select("bioId").lean();
  if (!biodata) return res.status(400).json({ message: "Please create your biodata first" });

  const result = await User.updateOne(
    { _id: req.member._id },
    { $set: { premiumRequest: true, bioId: biodata.bioId } }
  );
  res.send(result);
});

export default router;
