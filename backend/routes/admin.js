import express from "express";
import bcrypt from "bcryptjs";
import Admin from "../models/Admin.js";
import Biodata from "../models/Biodata.js";
import User from "../models/User.js";
import PremiumMember from "../models/PremiumMember.js";
import ContactRequest from "../models/ContactRequest.js";
import SuccessStory, { PUBLIC_STORIES } from "../models/SuccessStory.js";
import ContactEnquiry from "../models/ContactEnquiry.js";
import { signAdminToken, requireAdminAuth } from "../utils/adminAuth.js";
import { buildProfileData, createBiodata } from "../utils/profileData.js";
import { escapeRegex } from "../utils/biodataSearch.js";
import { rateLimit } from "../utils/rateLimit.js";
import ImageUpload from "../models/ImageUpload.js";
import {
  findUnusedImages, isGoneFromHost, isImageInUse, mayUseImages, noteRemovedLegacyImages, profileImages,
} from "../utils/imageStore.js";

const router = express.Router();

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

// POST /admin/auth/login -> { token, admin }
// Deliberately does not distinguish "unknown username" from "wrong password"
// in its response, to avoid leaking which usernames exist.
const loginLimit = rateLimit({ name: "admin-login", max: 20, windowMs: 15 * 60 * 1000 });
router.post("/admin/auth/login", loginLimit, async (req, res) => {
  const { username, password } = req.body || {};
  if (typeof username !== "string" || typeof password !== "string" || !username || !password) {
    return res.status(400).json({ message: "Username and password are required" });
  }

  const admin = await Admin.findOne({ username: username.toLowerCase().trim() });
  const valid = admin && (await bcrypt.compare(password, admin.passwordHash));

  if (!valid) {
    return res.status(401).json({ message: "Invalid username or password" });
  }

  admin.lastLoginAt = new Date();
  await admin.save();

  const token = signAdminToken(admin);
  res.json({
    token,
    admin: { id: admin._id, username: admin.username, name: admin.name, role: admin.role },
  });
});

// GET /admin/auth/me -> confirms the current token is still valid and returns the admin's identity
router.get("/admin/auth/me", requireAdminAuth, async (req, res) => {
  const admin = await Admin.findById(req.admin.sub).select("-passwordHash");
  res.json({ admin });
});

// Every route below requires a valid admin session.
router.use("/admin", requireAdminAuth);

// ---------------------------------------------------------------------------
// Profile moderation
// ---------------------------------------------------------------------------

// GET /admin/profiles -> filterable, paginated list of every biodata on the site
router.get("/admin/profiles", async (req, res) => {
  const {
    q = "",
    status = "",
    biodataType = "",
    division = "",
    occupation = "",
    premiumOnly = "",
    minAge = "",
    maxAge = "",
    page = 1,
    limit = 20,
    sort = "-createdAt",
  } = req.query;

  // Built as a list of clauses ANDed together, so the free-text search's own
  // $or and the division's own $or never collide with each other.
  const clauses = [];

  if (q) {
    const isNumeric = /^\d+$/.test(q);
    const pattern = escapeRegex(q); // "+91..." is a search term, not a regex
    clauses.push({
      $or: [
        { name: { $regex: pattern, $options: "i" } },
        { email: { $regex: pattern, $options: "i" } },
        { mobile: { $regex: pattern, $options: "i" } },
        ...(isNumeric ? [{ bioId: Number(q) }] : []),
      ],
    });
  }
  if (division) {
    clauses.push({
      $or: [
        { permanentDivision: { $regex: escapeRegex(division), $options: "i" } },
        { presentDivision: { $regex: escapeRegex(division), $options: "i" } },
      ],
    });
  }

  const query = clauses.length ? { $and: clauses } : {};
  if (status) query.status = status;
  if (biodataType) query.biodataType = biodataType;
  if (occupation) query.occupation = { $regex: escapeRegex(occupation), $options: "i" };
  if (minAge || maxAge) {
    query.age = {};
    if (minAge) query.age.$gte = Number(minAge);
    if (maxAge) query.age.$lte = Number(maxAge);
  }

  const pageNum = Math.max(parseInt(page) || 1, 1);
  const limitNum = Math.min(Math.max(parseInt(limit) || 20, 1), 100);

  let profiles = await Biodata.find(query)
    .sort(sort)
    .skip((pageNum - 1) * limitNum)
    .limit(limitNum)
    .lean();

  const total = await Biodata.countDocuments(query);

  if (premiumOnly === "true" && profiles.length) {
    const bioIds = profiles.map((p) => p.bioId);
    const premiumSet = new Set(
      (await PremiumMember.find({ bioId: { $in: bioIds } }).lean()).map((p) => p.bioId)
    );
    profiles = profiles.filter((p) => premiumSet.has(p.bioId));
  }

  // Attach premium plan info for display without a second round trip from the client.
  const bioIds = profiles.map((p) => p.bioId).filter((id) => id != null);
  const premiumMembers = bioIds.length
    ? await PremiumMember.find({ bioId: { $in: bioIds } }).lean()
    : [];
  const premiumByBioId = new Map(premiumMembers.map((m) => [m.bioId, m.planType || "Basic"]));

  const enriched = profiles.map((p) => ({
    ...p,
    isPremium: premiumByBioId.has(p.bioId),
    planType: premiumByBioId.get(p.bioId) || null,
  }));

  res.json({
    profiles: enriched,
    total,
    page: pageNum,
    totalPages: Math.max(Math.ceil(total / limitNum), 1),
  });
});

// GET /admin/profiles/:id -> single biodata (Mongo _id) with full detail for a review panel
router.get("/admin/profiles/:id", async (req, res) => {
  const biodata = await Biodata.findById(req.params.id).lean();
  if (!biodata) return res.status(404).json({ message: "Profile not found" });

  const premium = await PremiumMember.findOne({ bioId: biodata.bioId }).lean();
  res.json({ ...biodata, isPremium: !!premium, planType: premium?.planType || null });
});

const UNKNOWN_PHOTO = "A photo was not uploaded through this site. Please remove it and upload it again.";

// POST /admin/profiles -> admin creates a profile on behalf of a member. It is
// stored in the same collection and shape as user-submitted biodata, so it
// shows up on the public site (GET /biodatas, /biodatabyid) exactly the same,
// UNLESS it is saved as a draft (status:"draft" is excluded from every public
// route in backend/routes/biodatas.js).
// The field allowlist and validation live in utils/profileData.js, shared with
// the member routes.
router.post("/admin/profiles", async (req, res) => {
  const body = req.body || {};
  const action = body.action === "draft" ? "draft" : "publish";
  const { data, errors } = buildProfileData(body, action === "publish");

  if (errors.length) return res.status(400).json({ message: errors.join("; ") });

  if (await Biodata.exists({ email: data.email })) {
    return res.status(409).json({ message: "A profile with this email already exists" });
  }
  const duplicateMobile = data.mobile && (await Biodata.exists({ mobile: data.mobile }));
  if (duplicateMobile && !body.force) {
    return res.status(409).json({
      message: "Another profile already uses this mobile number.",
      duplicateMobileWarning: true,
    });
  }

  if (!(await mayUseImages(data.images || [], { ownerType: "admin" }))) {
    return res.status(400).json({ message: UNKNOWN_PHOTO });
  }

  data.status = action === "draft" ? "draft" : "active";

  const biodata = await createBiodata({ ...data, createdByAdmin: req.admin.sub });
  res.status(201).json({ success: true, data: biodata });
});

// PATCH /admin/profiles/:id -> edit an existing profile (resume a draft, fix
// a published profile, or promote a draft to published via `action:"publish"`).
// Uses the same allowlist/validation as create, so it can't be used to set
// unrelated fields (status, bioId, etc. are never read from the body here).
router.patch("/admin/profiles/:id", async (req, res) => {
  const existing = await Biodata.findById(req.params.id);
  if (!existing) return res.status(404).json({ message: "Profile not found" });

  const body = req.body || {};
  const action = body.action === "draft" ? "draft" : "publish";
  const { data, errors } = buildProfileData(body, action === "publish");

  if (errors.length) return res.status(400).json({ message: errors.join("; ") });

  if (data.email && data.email !== existing.email && (await Biodata.exists({ email: data.email }))) {
    return res.status(409).json({ message: "A profile with this email already exists" });
  }
  const duplicateMobile =
    data.mobile && data.mobile !== existing.mobile && (await Biodata.exists({ mobile: data.mobile }));
  if (duplicateMobile && !body.force) {
    return res.status(409).json({
      message: "Another profile already uses this mobile number.",
      duplicateMobileWarning: true,
    });
  }

  const current = profileImages(existing);
  if (data.images && !(await mayUseImages(data.images, { ownerType: "admin", current }))) {
    return res.status(400).json({ message: UNKNOWN_PHOTO });
  }

  data.status = action === "draft" ? "draft" : "active";

  Object.assign(existing, data);
  await existing.save();
  if (data.images) {
    await noteRemovedLegacyImages(current, data.images, { ownerType: "admin", owner: req.admin.sub });
  }
  res.json({ success: true, data: existing });
});

// PATCH /admin/profiles/:id/status -> archive / blacklist / reactivate a profile.
// This is the single source of truth the public site reads from (GET /biodatas
// and GET /biodatabyid both filter on `status`), so the change is instant.
router.patch("/admin/profiles/:id/status", async (req, res) => {
  const { status, reason = "" } = req.body || {};
  const allowed = ["active", "archived", "blacklisted"];

  if (!allowed.includes(status)) {
    return res.status(400).json({ message: `status must be one of: ${allowed.join(", ")}` });
  }

  const biodata = await Biodata.findByIdAndUpdate(
    req.params.id,
    { $set: { status, statusReason: reason, statusUpdatedAt: new Date() } },
    { returnDocument: "after" }
  );

  if (!biodata) return res.status(404).json({ message: "Profile not found" });
  res.json(biodata);
});

// ---------------------------------------------------------------------------
// "Get in Touch" enquiries
// ---------------------------------------------------------------------------

// GET /admin/enquiries?status=&page= -> newest first
router.get("/admin/enquiries", async (req, res) => {
  const query = ["new", "handled"].includes(req.query.status) ? { status: req.query.status } : {};
  const limit = 20;
  const total = await ContactEnquiry.countDocuments(query);
  const totalPages = Math.max(Math.ceil(total / limit), 1);
  const page = Math.min(Math.max(parseInt(req.query.page) || 1, 1), totalPages);

  const enquiries = await ContactEnquiry.find(query)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();
  res.json({ enquiries, total, page, totalPages });
});

// PATCH /admin/enquiries/:id/status { status: "new" | "handled" }
router.patch("/admin/enquiries/:id/status", async (req, res) => {
  const { status } = req.body || {};
  if (!["new", "handled"].includes(status)) {
    return res.status(400).json({ message: "status must be new or handled" });
  }
  const enquiry = await ContactEnquiry.findByIdAndUpdate(req.params.id, { $set: { status } }, { returnDocument: "after" });
  if (!enquiry) return res.status(404).json({ message: "Enquiry not found" });
  res.json(enquiry);
});

// ---------------------------------------------------------------------------
// Stored photos that nothing uses any more
// ---------------------------------------------------------------------------
// imgbb has no documented delete call, only a private delete link per photo, so
// a person opens the link and the server then checks the photo is really gone.

// GET /admin/unused-images -> oldest first, with their delete links
router.get("/admin/unused-images", async (req, res) => {
  const unused = await findUnusedImages();
  res.set("Cache-Control", "no-store");
  res.json({
    total: unused.length,
    images: unused.slice(0, 50).map(({ _id, url, deleteUrl, legacy, owner, ownerType, createdAt }) => ({
      _id, url, deleteUrl: deleteUrl || "", legacy, owner: ownerType === "member" ? owner : "Staff", createdAt,
    })),
  });
});

// PATCH /admin/unused-images/:id/deleted -> records a deletion after verifying it
router.patch("/admin/unused-images/:id/deleted", async (req, res) => {
  const image = await ImageUpload.findOne({ _id: req.params.id, deletedAt: null });
  if (!image) return res.status(404).json({ message: "Photo not found" });
  if (await isImageInUse(image.url)) {
    return res.status(409).json({ message: "This photo is in use again and must not be deleted" });
  }

  let gone;
  try {
    gone = await isGoneFromHost(image.url);
  } catch {
    return res.status(502).json({ message: "The image host could not be reached. Please try again." });
  }
  if (gone === false) {
    return res.status(409).json({ message: "The photo is still online. Delete it with the link first; it can take a few minutes to disappear." });
  }
  // gone === null: hosted elsewhere, so the staff member's word is all there is.
  image.deletedAt = new Date();
  await image.save();
  res.json({ success: true, verified: gone === true });
});

// ---------------------------------------------------------------------------
// Statistics dashboard
// ---------------------------------------------------------------------------

// GET /admin/stats -> everything the dashboard needs in one call
router.get("/admin/stats", async (req, res) => {
  const [
    totalProfiles,
    activeProfiles,
    archivedProfiles,
    blacklistedProfiles,
    maleProfiles,
    femaleProfiles,
    totalUsers,
    premiumMembers,
    contactRequestCount,
    marriageCount,
    genderByStatus,
    signupsByMonthRaw,
    topOccupationsRaw,
    topLocationsRaw,
  ] = await Promise.all([
    Biodata.countDocuments(),
    Biodata.countDocuments({ status: "active" }),
    Biodata.countDocuments({ status: "archived" }),
    Biodata.countDocuments({ status: "blacklisted" }),
    Biodata.countDocuments({ biodataType: "Male" }),
    Biodata.countDocuments({ biodataType: "Female" }),
    User.countDocuments(),
    PremiumMember.find().lean(),
    ContactRequest.countDocuments(),
    SuccessStory.countDocuments(PUBLIC_STORIES),
    Biodata.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Biodata.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
    Biodata.aggregate([
      { $match: { occupation: { $nin: [null, ""] } } },
      { $group: { _id: "$occupation", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]),
    Biodata.aggregate([
      { $match: { permanentDivision: { $nin: [null, ""] } } },
      { $group: { _id: "$permanentDivision", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]),
  ]);

  // Plan-tier breakdown (which plan is most common among paying members).
  const planCounts = premiumMembers.reduce((acc, member) => {
    const plan = member.planType || "Basic";
    acc[plan] = (acc[plan] || 0) + 1;
    return acc;
  }, {});
  const mostCommonPlan =
    Object.entries(planCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

  res.json({
    profiles: {
      total: totalProfiles,
      active: activeProfiles,
      archived: archivedProfiles,
      blacklisted: blacklistedProfiles,
      male: maleProfiles,
      female: femaleProfiles,
      other: totalProfiles - maleProfiles - femaleProfiles,
    },
    users: {
      total: totalUsers,
    },
    premium: {
      total: premiumMembers.length,
      planCounts,
      mostCommonPlan,
    },
    engagement: {
      contactRequests: contactRequestCount,
      estimatedRevenue: contactRequestCount * 5,
      successStories: marriageCount,
    },
    charts: {
      statusBreakdown: genderByStatus.map((s) => ({ status: s._id, count: s.count })),
      signupsByMonth: signupsByMonthRaw.map((s) => ({ month: s._id, count: s.count })),
      topOccupations: topOccupationsRaw.map((s) => ({ occupation: s._id, count: s.count })),
      topLocations: topLocationsRaw.map((s) => ({ location: s._id, count: s.count })),
    },
  });
});

export default router;
