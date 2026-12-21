// The profile search criteria, and their representation in the page URL. The
// keys are exactly the query parameters accepted by GET /biodatas.
export const AGE_MIN = 18;
export const AGE_MAX = 60; // top of the slider, meaning "60 and above"

export const EMPTY_FILTERS = {
  biodataType: "",
  minAge: AGE_MIN,
  maxAge: AGE_MAX,
  religion: "",
  region: "",
  country: "",
  state: "",
  district: "",
  city: "",
};

const TYPES = ["Male", "Female"];
const REGIONS = ["kerala", "india", "global"];
const sameText = (a, b) => a.toLowerCase() === b.toLowerCase();

const parseAge = (value, fallback) => {
  const age = Number(value);
  if (!value || !Number.isInteger(age)) return fallback;
  return Math.min(Math.max(age, AGE_MIN), AGE_MAX);
};

// Reads filters from the URL, ignoring anything invalid (URLs get hand-edited).
export function filtersFromParams(params) {
  const read = (key) => (params.get(key) || "").trim();
  const minAge = parseAge(read("minAge"), AGE_MIN);
  const maxAge = parseAge(read("maxAge"), AGE_MAX);
  return {
    biodataType: TYPES.find((t) => sameText(t, read("biodataType"))) || "",
    minAge: Math.min(minAge, maxAge),
    maxAge: Math.max(minAge, maxAge),
    religion: read("religion"),
    region: REGIONS.find((r) => sameText(r, read("region"))) || "",
    country: read("country"),
    state: read("state"),
    district: read("district"),
    city: read("city"),
  };
}

// The inverse: only criteria that actually restrict the results are included.
export function filtersToParams(filters) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== "" && value !== EMPTY_FILTERS[key]) params.set(key, String(value));
  });
  return params;
}

// --- Location dropdowns -----------------------------------------------------
// `locations` is the list of { country, state, district, city } that really
// occur among the visible profiles (GET /biodatas/locations).

const LEVELS = ["country", "state", "district", "city"];

// Choosing a region already fixes these levels, so they are not offered.
const LEVELS_FIXED_BY_REGION = { kerala: ["country", "state"], india: ["country"] };
export const visibleLevels = (region) =>
  LEVELS.filter((level) => !LEVELS_FIXED_BY_REGION[region]?.includes(level));

const inRegion = (location, region) => {
  if (region === "kerala") return sameText(location.state, "Kerala");
  if (region === "india") return sameText(location.country, "India");
  if (region === "global") return !!location.country && !sameText(location.country, "India");
  return true;
};

// Values offered for `level`, limited to what fits the levels above it.
export function locationOptions(locations, filters, level) {
  const parents = LEVELS.slice(0, LEVELS.indexOf(level));
  const unique = new Map();
  locations.forEach((location) => {
    const fits =
      inRegion(location, filters.region) &&
      parents.every((p) => !filters[p] || sameText(location[p], filters[p]));
    const value = location[level];
    if (fits && value && !unique.has(value.toLowerCase())) unique.set(value.toLowerCase(), value);
  });
  return [...unique.values()].sort((a, b) => a.localeCompare(b));
}

// Applies a location change, then clears every lower-level choice that no
// longer fits it (a compatible one, e.g. Kochi after picking Kerala, is kept).
export function changeLocation(locations, filters, key, value) {
  const next = { ...filters, [key]: value };
  const visible = visibleLevels(next.region);
  LEVELS.slice(LEVELS.indexOf(key) + 1).forEach((level) => {
    const fits =
      visible.includes(level) &&
      locationOptions(locations, next, level).some((option) => sameText(option, next[level]));
    if (!fits) next[level] = "";
  });
  return next;
}
