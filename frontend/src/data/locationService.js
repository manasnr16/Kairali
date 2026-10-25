import { Country, State, City } from "country-state-city";
import { KERALA_DISTRICTS } from "./biodataOptions";

// Thin wrapper around `country-state-city` (bundled dataset, no network
// calls) so every location dropdown in the app (native location, current
// residence, employment country, partner preferences) shares one source of
// truth instead of each component keeping its own country/state list.

export const getCountries = () =>
  Country.getAllCountries().map((c) => ({ isoCode: c.isoCode, name: c.name }));

export const getStates = (countryName) => {
  const country = Country.getAllCountries().find((c) => c.name === countryName);
  if (!country) return [];
  return State.getStatesOfCountry(country.isoCode).map((s) => ({ isoCode: s.isoCode, name: s.name }));
};

export const getCities = (countryName, stateName) => {
  const country = Country.getAllCountries().find((c) => c.name === countryName);
  if (!country) return [];
  const state = State.getStatesOfCountry(country.isoCode).find((s) => s.name === stateName);
  if (!state) return [];
  return City.getCitiesOfState(country.isoCode, state.isoCode).map((c) => c.name);
};

// What to call the first-level administrative division for a given country —
// most countries use "State", but a few have a more natural local term.
const REGION_LABELS = {
  "United Arab Emirates": "Emirate",
  Australia: "State / Territory",
  Canada: "Province / Territory",
  "United States": "State",
};
export const regionLabel = (countryName) => REGION_LABELS[countryName] || "State / Region";

// Only India/Kerala gets a fixed district dropdown; everywhere else district
// is a free-text field (the dataset doesn't have reliable district-level data
// for most countries, and the brief explicitly allows manual entry).
export const hasFixedDistricts = (countryName, stateName) =>
  countryName === "India" && stateName === "Kerala";

export const getDistricts = (countryName, stateName) =>
  hasFixedDistricts(countryName, stateName) ? KERALA_DISTRICTS : [];

// Mirrors backend/routes/admin.js's deriveDivision — kept here too so the
// member-facing self-edit form (which posts straight to backend/routes/
// biodatas.js, a route this redesign doesn't touch) can still populate the
// legacy permanentDivision/presentDivision fields that admin search/filter
// and older display code read.
export const deriveDivision = ({ country, state, district, city }) => {
  if (country === "India" && state === "Kerala" && district) return district;
  return [city, state, country].filter(Boolean).join(", ");
};
