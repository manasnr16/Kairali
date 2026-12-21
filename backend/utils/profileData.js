import { createRequire } from "node:module";
import Biodata from "../models/Biodata.js";

// Only these two files: the package's entry point also loads 8 MB of cities,
// which the API never uses and would slow down every cold start.
const require = createRequire(import.meta.url);
const countries = require("country-state-city/lib/assets/country.json");
const states = require("country-state-city/lib/assets/state.json");

// Single source of truth for what may be written to, and read publicly from,
// a biodata. Used by both the admin panel and the member routes.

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

export function computeAge(dob) {
  // "YYYY-MM-DD" alone is parsed as UTC, which shifts the birthday by a day in
  // timezones behind UTC; adding a time makes it local.
  const birth = new Date(/^\d{4}-\d{2}-\d{2}$/.test(dob) ? `${dob}T00:00:00` : dob);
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
  const country = countries.find(
    (c) => c.name.toLowerCase() === String(countryName).toLowerCase()
  );
  if (!country) return false;
  return states.some(
    (s) => s.countryCode === country.isoCode && s.name.toLowerCase() === String(stateName).toLowerCase()
  );
}

// Shared by create (POST) and edit (PATCH). Returns { data, errors, images }.
// `requireFull` toggles PUBLISH_REQUIRED vs DRAFT_REQUIRED and the image count.
export function buildProfileData(body, requireFull) {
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
  // A blanked-out optional income must actually be cleared on edit.
  if (body.annualIncome === "" || body.annualIncome === null) data.annualIncome = null;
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

  if (data.annualIncome != null && !data.incomeCurrency) {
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
    } else if (new Set(images).size !== images.length) {
      errors.push("Each image can only be added once");
    } else if (images.some((u) => !/^https:\/\/\S+$/.test(u))) {
      errors.push("Images must be https URLs");
    } else {
      data.images = images;
      data.profileImage = images[0] || "";
    }
  }

  return { data, errors };
}

// bioId is the public profile number; take max+1 (not count+1, which collides
// after any deletion) and retry if two creates race.
export async function createBiodata(data) {
  for (let attempt = 0; ; attempt++) {
    const last = await Biodata.findOne().sort({ bioId: -1 }).select("bioId").lean();
    try {
      return await Biodata.create({ ...data, bioId: (last?.bioId || 0) + 1 });
    } catch (err) {
      if (err.code !== 11000 || attempt === 2) throw err;
    }
  }
}

// ---------------------------------------------------------------------------
// What other people get to see
// ---------------------------------------------------------------------------

// Allowlists, so a newly added column is private until someone decides otherwise.
const CARD_FIELDS = [
  "_id", "bioId", "biodataType", "name", "profileImage", "maritalStatus",
  "religion", "occupation", "presentDivision",
];
const DETAIL_FIELDS = [
  ...CARD_FIELDS,
  "images", "height", "weight", "race", "fatherName", "motherName", "motherTongue",
  "community", "permanentDivision", "qualification", "specialization", "employer",
  "nativeCountry", "nativeState", "nativeCity", "currentCountry", "currentState",
  "currentCity", "residenceClassification", "preferredAgeMin", "preferredAgeMax",
];

// Fields to load for a card; dob is read only to work out the current age.
export const CARD_PROJECTION = [...CARD_FIELDS, "dob", "age"].join(" ");

const pick = (doc, fields) =>
  Object.fromEntries(fields.filter((f) => doc[f] !== undefined).map((f) => [f, doc[f]]));

// The stored `age` was computed when the profile was last saved, so it goes
// stale; prefer the date of birth whenever it is usable.
const currentAge = (doc) => (doc.dob ? computeAge(doc.dob) : null) ?? doc.age ?? null;

export const toPublicCard = (doc) => ({ ...pick(doc, CARD_FIELDS), age: currentAge(doc) });

export const toPublicDetail = (doc, { includeContact = false } = {}) => ({
  ...pick(doc, DETAIL_FIELDS),
  age: currentAge(doc),
  contactVisible: includeContact,
  ...(includeContact ? pick(doc, ["mobile", "email"]) : {}),
});
