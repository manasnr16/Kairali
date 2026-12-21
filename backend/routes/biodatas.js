import express from "express";
import Biodata from "../models/Biodata.js";
import ContactRequest from "../models/ContactRequest.js";
import { findUserByEmail, ownsAccount, requireFirebaseAuth, requireMember, requireOwnEmail } from "../utils/firebaseAuth.js";
import {
  CARD_PROJECTION, buildProfileData, createBiodata, toPublicCard, toPublicDetail,
} from "../utils/profileData.js";
import { mayUseImages, noteRemovedLegacyImages, profileImages } from "../utils/imageStore.js";
import { buildSearchFilter, resolveLocation } from "../utils/biodataSearch.js";

const router = express.Router();

const NOT_YOUR_PHOTO = "A photo could not be verified as yours. Please remove it and upload it again.";

// GET /biodatas?biodataType=&minAge=&maxAge=&religion=&region=&country=&state=
//     &district=&city=&page=&limit=
// Public listing: { biodatas, total, page, totalPages }. Only card fields are
// returned (no contact details, no date of birth). Archived/blacklisted
// profiles are excluded so a moderation action is instantly reflected here.
router.get("/biodatas", async (req, res) => {
  const { filter, error } = buildSearchFilter(req.query);
  if (error) return res.status(400).json({ message: error });

  const limit = Math.min(Math.max(parseInt(req.query.limit) || 12, 1), 50);
  const total = await Biodata.countDocuments(filter);
  const totalPages = Math.max(Math.ceil(total / limit), 1);
  const page = Math.min(Math.max(parseInt(req.query.page) || 1, 1), totalPages);

  const biodatas = await Biodata.find(filter)
    .select(CARD_PROJECTION)
    .sort({ bioId: 1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  res.json({ biodatas: biodatas.map(toPublicCard), total, page, totalPages });
});

// GET /biodatas/locations -> distinct { country, state, district, city } of the
// visible profiles, used to fill the location filter dropdowns.
router.get("/biodatas/locations", async (req, res) => {
  const fields = ["currentCountry", "currentState", "currentDistrict", "currentCity", "presentDivision"];
  const groups = await Biodata.aggregate([
    { $match: { status: "active" } },
    { $group: { _id: Object.fromEntries(fields.map((f) => [f, `$${f}`])) } },
  ]);

  const unique = new Map();
  groups.forEach(({ _id }) => {
    const location = resolveLocation(_id);
    const key = Object.values(location).join("|").toLowerCase();
    if (key !== "|||" && !unique.has(key)) unique.set(key, location);
  });
  res.json([...unique.values()]);
});

// GET /biodata?email= -> the logged-in user's own biodata, regardless of
// moderation status, so an archived/blacklisted owner can still see their profile.
router.get("/biodata", requireFirebaseAuth, requireOwnEmail, async (req, res) => {
  // Someone who has not proven their address yet simply has no biodata.
  const member = await findUserByEmail(req.auth.email);
  const biodata = member && (await ownsAccount(member, req.auth)) && (await Biodata.findOne({ email: req.auth.email }));
  if (!biodata) return res.send({ success: false, data: null });
  res.send({ success: true, data: biodata });
});

// GET /biodatabyid/:biodataId -> single biodata by its public bioId number.
// Members only, like the page showing it. Hidden (404) once archived or
// blacklisted, so a shared link stops resolving too. Contact details are
// included only for the owner, premium members, and approved requests.
router.get("/biodatabyid/:biodataId", requireMember, async (req, res) => {
  const bioId = Number(req.params.biodataId);
  const biodata = Number.isInteger(bioId) && (await Biodata.findOne({ bioId, status: "active" }).lean());
  if (!biodata) return res.status(404).send({ message: "Biodata not found" });

  const includeContact =
    biodata.email === req.auth.email ||
    req.member.isPremium ||
    !!(await ContactRequest.exists({
      biodataId: bioId,
      requestEmail: req.auth.email,
      status: "approved",
    }));
  res.send(toPublicDetail(biodata, { includeContact }));
});

// POST /add-biodata -> create the logged-in member's biodata
router.post("/add-biodata", requireMember, async (req, res) => {
  const { data, errors } = buildProfileData({ ...req.body, email: req.auth.email }, true);
  if (errors.length) return res.status(400).json({ message: errors.join("; ") });

  if (await Biodata.exists({ email: req.auth.email })) {
    return res.status(409).json({ message: "You already have a biodata. Please refresh the page to edit it." });
  }
  if (!(await mayUseImages(data.images || [], { ownerType: "member", owner: req.auth.email }))) {
    return res.status(400).json({ message: NOT_YOUR_PHOTO });
  }
  const biodata = await createBiodata(data);
  res.status(201).send({ success: true, data: biodata });
});

// PATCH /update-biodata/:email -> edit the logged-in member's own biodata.
// Moderation status is deliberately not changeable here.
router.patch("/update-biodata/:email", requireMember, requireOwnEmail, async (req, res) => {
  const { data, errors } = buildProfileData({ ...req.body, email: req.auth.email }, true);
  if (errors.length) return res.status(400).json({ message: errors.join("; ") });

  const before = await Biodata.findOne({ email: req.auth.email }).select("images profileImage").lean();
  if (!before) return res.status(404).json({ message: "Biodata not found" });
  const owner = { ownerType: "member", owner: req.auth.email };
  const current = profileImages(before);
  if (data.images && !(await mayUseImages(data.images, { ...owner, current }))) {
    return res.status(400).json({ message: NOT_YOUR_PHOTO });
  }

  const biodata = await Biodata.findOneAndUpdate({ email: req.auth.email }, { $set: data }, { returnDocument: "after" });
  if (!biodata) return res.status(404).json({ message: "Biodata not found" });
  if (data.images) await noteRemovedLegacyImages(current, data.images, owner);
  res.send({ success: true, data: biodata });
});

export default router;
