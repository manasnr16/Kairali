// Turns the public listing's query string into a MongoDB filter.

// Keep in sync with DIVISIONS in frontend/src/data/biodataOptions.js.
const KERALA_DISTRICTS = [
  "Thiruvananthapuram", "Kollam", "Pathanamthitta", "Alappuzha", "Kottayam",
  "Idukki", "Ernakulam", "Thrissur", "Palakkad", "Malappuram",
  "Kozhikode", "Wayanad", "Kannur", "Kasaragod",
];

export const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const text = (value) => (typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "");
const same = (a, b) => text(a).toLowerCase() === text(b).toLowerCase();

// Case-insensitive and tolerant of stray whitespace in stored values.
const source = (value) => escapeRegex(value).replace(/ /g, "\\s+");
const exactly = (value) => new RegExp(`^\\s*${source(value)}\\s*$`, "i");

// Profiles saved before the country/state/district/city fields existed only
// have presentDivision: either a Kerala district, or "city, state, country".
const NO_STRUCTURED_LOCATION = { currentCountry: { $in: [null, ""] } };
const legacy = (condition) => ({ $and: [NO_STRUCTURED_LOCATION, condition] });
const legacyPart = (value) =>
  legacy({ presentDivision: new RegExp(`(^|,)\\s*${source(value)}\\s*(,|$)`, "i") });
const legacyKeralaDistrict = legacy({
  presentDivision: new RegExp(`^\\s*(${KERALA_DISTRICTS.join("|")})\\s*$`, "i"),
});

const countryIs = (value) => ({
  $or: [
    { currentCountry: exactly(value) },
    legacyPart(value),
    ...(same(value, "India") ? [legacyKeralaDistrict] : []),
  ],
});
const stateIs = (value) => ({
  $or: [
    { currentState: exactly(value) },
    legacyPart(value),
    ...(same(value, "Kerala") ? [legacyKeralaDistrict] : []),
  ],
});
const districtIs = (value) => ({ $or: [{ currentDistrict: exactly(value) }, legacyPart(value)] });
const cityIs = (value) => ({ $or: [{ currentCity: exactly(value) }, legacyPart(value)] });

const REGIONS = {
  kerala: () => [stateIs("Kerala")],
  india: () => [countryIs("India")],
  global: () => [
    {
      $or: [
        { currentCountry: { $nin: [null, "", /^\s*india\s*$/i] } },
        // A legacy value only names a country when it has several parts.
        legacy({ presentDivision: { $regex: /,/, $not: /,\s*india\s*$/i } }),
      ],
    },
  ],
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const isoYearsAgo = (years) => {
  const now = new Date();
  // Built by hand so 29 February needs no special handling: the comparison is
  // on strings, and "2001-02-29" still sorts correctly.
  const pad = (n, width = 2) => String(n).padStart(width, "0");
  return `${pad(now.getFullYear() - years, 4)}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

// Uses the date of birth, because the stored age is only as fresh as the last
// profile edit; the stored age is the fallback for records without a usable dob.
function ageBetween(min, max) {
  const dob = { $regex: ISO_DATE };
  const age = {};
  if (min !== null) {
    dob.$lte = isoYearsAgo(min);
    age.$gte = min;
  }
  if (max !== null) {
    dob.$gt = isoYearsAgo(max + 1);
    age.$lte = max;
  }
  return { $or: [{ dob }, { dob: { $not: ISO_DATE }, age }] };
}

const parseAge = (value) => {
  if (value === undefined || value === "") return null;
  const age = Number(value);
  return Number.isInteger(age) && age >= 18 && age <= 120 ? age : NaN;
};

// Returns { filter } or { error } for GET /biodatas.
export function buildSearchFilter(query) {
  const clauses = [{ status: "active" }];

  const type = text(query.biodataType);
  if (type) {
    if (!same(type, "Male") && !same(type, "Female")) return { error: "biodataType must be Male or Female" };
    clauses.push({ biodataType: exactly(type) });
  }

  const min = parseAge(query.minAge);
  const max = parseAge(query.maxAge);
  if (Number.isNaN(min) || Number.isNaN(max)) return { error: "Ages must be whole numbers from 18 to 120" };
  if (min !== null && max !== null && min > max) return { error: "Minimum age cannot be above maximum age" };
  if (min !== null || max !== null) clauses.push(ageBetween(min, max));

  const religion = text(query.religion);
  if (religion) clauses.push({ religion: exactly(religion) });

  const region = text(query.region).toLowerCase();
  if (region) {
    if (!Object.hasOwn(REGIONS, region)) return { error: "region must be kerala, india or global" };
    clauses.push(...REGIONS[region]());
  }

  for (const [field, build] of Object.entries({
    country: countryIs, state: stateIs, district: districtIs, city: cityIs,
  })) {
    const value = text(query[field]);
    if (value) clauses.push(build(value));
  }

  return { filter: { $and: clauses } };
}

// { country, state, district, city } for a profile of either generation. Feeds
// the location dropdowns, so every option offered matches at least one profile.
export function resolveLocation(doc) {
  if (text(doc.currentCountry)) {
    return {
      country: text(doc.currentCountry),
      state: text(doc.currentState),
      district: text(doc.currentDistrict),
      city: text(doc.currentCity),
    };
  }
  const parts = text(doc.presentDivision).split(",").map((p) => p.trim()).filter(Boolean);
  const district = parts.length === 1 && KERALA_DISTRICTS.find((d) => same(d, parts[0]));
  if (district) return { country: "India", state: "Kerala", district, city: "" };
  if (parts.length === 3) return { country: parts[2], state: parts[1], district: "", city: parts[0] };
  if (parts.length === 2) return { country: parts[1], state: parts[0], district: "", city: "" };
  return { country: "", state: "", district: "", city: parts[0] || "" };
}
