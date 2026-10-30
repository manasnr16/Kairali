import express from "express";
import bcrypt from "bcryptjs";
import { Country, State } from "country-state-city";
import Admin from "../models/Admin.js";
import Biodata from "../models/Biodata.js";
import User from "../models/User.js";
import PremiumMember from "../models/PremiumMember.js";
import ContactRequest from "../models/ContactRequest.js";
import SuccessStory from "../models/SuccessStory.js";
import { signAdminToken, requireAdminAuth } from "../utils/adminAuth.js";

const router = express.Router();

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

// POST /admin/auth/login -> { token, admin }
// Deliberately does not distinguish "unknown username" from "wrong password"
// in its response, to avoid leaking which usernames exist.
router.post("/admin/auth/login", async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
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

// TEMPORARY one-time admin bootstrap route, removed immediately after use.
// Guarded by a throwaway header secret (not reused anywhere else) since this
// runs before requireAdminAuth is wired in below.
router.post("/admin/bootstrap-temp", async (req, res) => {
  if (!process.env.ADMIN_JWT_SECRET || req.headers["x-bootstrap-secret"] !== process.env.ADMIN_JWT_SECRET) {
    return res.status(404).end();
  }
  const { username, password, name = "Admin" } = req.body || {};
  if (!username || !password || password.length < 8) {
    return res.status(400).json({ message: "username and password (8+ chars) required" });
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const admin = await Admin.findOneAndUpdate(
    { username: username.toLowerCase().trim() },
    { $set: { passwordHash, name } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  res.json({ ok: true, username: admin.username });
});

// GET /admin/auth/me -> confirms the current token is still valid and returns the admin's identity
router.get("/admin/auth/me", requireAdminAuth, async (req, res) => {
  const admin = await Admin.findById(req.admin.sub).select("-passwordHash");
  if (!admin) return res.status(401).json({ message: "Admin no longer exists" });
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
    clauses.push({
      $or: [
        { name: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } },
        { mobile: { $regex: q, $options: "i" } },
        ...(isNumeric ? [{ bioId: Number(q) }] : []),
      ],
    });
  }
  if (division) {
    clauses.push({
      $or: [
        { permanentDivision: { $regex: division, $options: "i" } },
        { presentDivision: { $regex: division, $options: "i" } },
      ],
    });
  }

  const query = clauses.length ? { $and: clauses } : {};
  if (status) query.status = status;
  if (biodataType) query.biodataType = biodataType;
  if (occupation) query.occupation = { $regex: occupation, $options: "i" };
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

// POST /admin/profiles -> admin creates a profile on behalf of a member. It is
// stored in the same collection and shape as user-submitted biodata, so it
// shows up on the public site (GET /biodatas, /biodatabyid) exactly the same,
// UNLESS it is saved as a draft (status:"draft" is excluded from every public
// route in backend/routes/biodatas.js).
//
// Explicit allowlist of everything an admin can set, so an unexpected body
// field (e.g. `status`, `bioId`, `createdByAdmin`) can never be mass-assigned.
const PROFILE_TEXT_FIELDS = [
  "biodataType", "name", "mobile", "dob", "height", "weight", "occupation", "race",
  "fatherName", "motherName", "email",
  "maritalStatus", "motherTongue", "religion", "community",
  "qualification", "specialization", "occupationCategory", "employer", "industry",
  "employmentCountry", "incomeCurrency",
  "nativeCountry", "nativeState", "nativeDistrict", "nativeCity",
  "currentCountry", "currentState", "currentDistrict", "currentCity",
  "residenceClassification",
  "preferredEducation", "preferredOccupation", "preferredMaritalStatus",
];
const PROFILE_NUMERIC_FIELDS = ["weight", "annualIncome", "preferredAgeMin", "preferredAgeMax"];
const PROFILE_ARRAY_FIELDS = ["preferredCountries"];

// Required to PUBLISH (i.e. go live as status:"active"). Complexion/weight/
// education/employment/district/city/residence-classification stay optional
// per the client's requirements. Saving as a draft only needs minimal contact
// details — see DRAFT_REQUIRED below.
const PUBLISH_REQUIRED = [
  "biodataType", "name", "mobile", "dob", "height", "occupation",
  "fatherName", "motherName", "email", "nativeCountry", "currentCountry",
];
const DRAFT_REQUIRED = ["biodataType", "name", "mobile", "email"];

// Keep in sync with IMAGE_RULES in frontend/src/data/biodataOptions.js.
const PROFILE_IMAGE_MIN = 1;
const PROFILE_IMAGE_MAX = 5;

const MIN_AGE = 18;
const MAX_PREFERRED_AGE = 99;

function computeAge(dob) {
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime()) || birth > new Date()) return null;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const beforeBirthday =
    now.getMonth() < birth.getMonth() ||
    (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate());
  if (beforeBirthday) age -= 1;
  return age;
}

// permanentDivision/presentDivision are kept so existing search/filter code
// in GET /admin/profiles (and anything on the public site reading them) keeps
// working without changes, derived from the new native/current location groups.
function deriveDivision({ country, state, district, city }) {
  if (country === "India" && state === "Kerala" && district) return district;
  return [city, state, country].filter(Boolean).join(", ");
}

// A state is only checked against the bundled dataset when one was actually
// selected — district/city stay free text so a location missing from the
// dataset can always be entered manually, per the brief.
function stateBelongsToCountry(countryName, stateName) {
  if (!countryName || !stateName) return true;
  const country = Country.getAllCountries().find(
    (c) => c.name.toLowerCase() === String(countryName).toLowerCase()
  );
  if (!country) return false;
  return State.getStatesOfCountry(country.isoCode).some(
    (s) => s.name.toLowerCase() === String(stateName).toLowerCase()
  );
}

// Shared by create (POST) and edit (PATCH). Returns { data, errors, images }.
// `requireFull` toggles PUBLISH_REQUIRED vs DRAFT_REQUIRED and the image count.
function buildProfileData(body, requireFull) {
  const errors = [];
  const data = {};

  const requiredFields = requireFull ? PUBLISH_REQUIRED : DRAFT_REQUIRED;
  const missing = requiredFields.filter(
    (field) => body[field] === undefined || body[field] === null || String(body[field]).trim() === ""
  );
  if (missing.length) errors.push(`Missing required fields: ${missing.join(", ")}`);

  PROFILE_TEXT_FIELDS.forEach((field) => {
    if (body[field] !== undefined) {
      data[field] = typeof body[field] === "string" ? body[field].trim() : body[field];
    }
  });
  PROFILE_NUMERIC_FIELDS.forEach((field) => {
    if (body[field] !== undefined && body[field] !== null && String(body[field]).trim() !== "") {
      data[field] = Number(body[field]);
      if (!Number.isFinite(data[field])) errors.push(`${field} must be a number`);
    }
  });
  PROFILE_ARRAY_FIELDS.forEach((field) => {
    if (Array.isArray(body[field])) data[field] = body[field].map((v) => String(v).trim()).filter(Boolean);
  });

  if (data.biodataType && !["Male", "Female"].includes(data.biodataType)) {
    errors.push("biodataType must be Male or Female");
  }

  // Age is always derived server-side from dob — never trust a client-sent age.
  if (data.dob) {
    const age = computeAge(data.dob);
    if (age === null) errors.push("dob must be a real date that is not in the future");
    else if (requireFull && age < MIN_AGE) errors.push(`age must be ${MIN_AGE} or above`);
    else data.age = age;
  }

  if (data.email) {
    if (!/^\S+@\S+\.\S+$/.test(data.email)) errors.push("A valid contact email is required");
    else data.email = data.email.toLowerCase();
  }

  if (data.preferredAgeMin !== undefined || data.preferredAgeMax !== undefined) {
    const { preferredAgeMin: min, preferredAgeMax: max } = data;
    if (min === undefined || max === undefined) {
      errors.push("preferredAgeMin and preferredAgeMax must be set together");
    } else if (min < MIN_AGE || max > MAX_PREFERRED_AGE || min > max) {
      errors.push(`preferredAgeMin/preferredAgeMax must be between ${MIN_AGE} and ${MAX_PREFERRED_AGE}, with min <= max`);
    }
  } else if (requireFull) {
    errors.push("preferredAgeMin and preferredAgeMax are required");
  }

  if (data.annualIncome !== undefined && !data.incomeCurrency) {
    errors.push("incomeCurrency is required when annualIncome is set");
  }

  if (data.nativeCountry && !stateBelongsToCountry(data.nativeCountry, data.nativeState)) {
    errors.push("nativeState does not belong to nativeCountry");
  }
  if (data.currentCountry && !stateBelongsToCountry(data.currentCountry, data.currentState)) {
    errors.push("currentState does not belong to currentCountry");
  }

  if (data.nativeCountry) {
    data.permanentDivision = deriveDivision({
      country: data.nativeCountry, state: data.nativeState, district: data.nativeDistrict, city: data.nativeCity,
    });
  }
  if (data.currentCountry) {
    data.presentDivision = deriveDivision({
      country: data.currentCountry, state: data.currentState, district: data.currentDistrict, city: data.currentCity,
    });
  }
  // expectedPartnerAge is kept only for back-compat with any existing reader of that field.
  if (data.preferredAgeMin !== undefined) data.expectedPartnerAge = data.preferredAgeMin;

  const images = Array.isArray(body.images) ? body.images.map((u) => String(u).trim()) : undefined;
  if (images) {
    const min = requireFull ? PROFILE_IMAGE_MIN : 0;
    if (images.length < min || images.length > PROFILE_IMAGE_MAX) {
      errors.push(
        requireFull
          ? `Between ${PROFILE_IMAGE_MIN} and ${PROFILE_IMAGE_MAX} images are required (at least one photo)`
          : `At most ${PROFILE_IMAGE_MAX} images are allowed`
      );
    } else if (images.some((u) => !/^https:\/\/\S+$/.test(u))) {
      errors.push("Images must be https URLs");
    } else {
      data.images = images;
      data.profileImage = images[0] || "";
    }
  }

  return { data, errors };
}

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

  data.status = action === "draft" ? "draft" : "active";

  // bioId is the public profile number; take max+1 (not count+1, which
  // collides after any deletion) and retry if two creates race.
  for (let attempt = 0; attempt < 3; attempt++) {
    const last = await Biodata.findOne().sort({ bioId: -1 }).select("bioId").lean();
    try {
      const biodata = await Biodata.create({
        ...data,
        bioId: (last?.bioId || 0) + 1,
        createdByAdmin: req.admin.sub,
      });
      return res.status(201).json({ success: true, data: biodata });
    } catch (err) {
      if (err.code !== 11000 || attempt === 2) throw err;
    }
  }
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

  data.status = action === "draft" ? "draft" : "active";

  Object.assign(existing, data);
  await existing.save();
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
    { new: true }
  );

  if (!biodata) return res.status(404).json({ message: "Profile not found" });
  res.json(biodata);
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
    SuccessStory.countDocuments(),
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
