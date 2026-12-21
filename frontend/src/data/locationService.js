import { KERALA_DISTRICTS } from "./biodataOptions";
import regions from "./locations/regions.json"; // [[isoCode, name, [state, ...]], ...]

// One source of truth for every location dropdown (native location, current
// residence, employment country, partner preferences). The data is generated
// from `country-state-city` by scripts/buildLocationData.mjs. Countries and
// states are small and always available; cities are 100 times larger, so they
// are loaded per country, when a state of that country is first selected.
const cityFiles = import.meta.glob("./locations/cities/*.json", { import: "default" });

const COUNTRIES = regions.map(([isoCode, name]) => ({ isoCode, name }));
const regionByCountry = new Map(regions.map((region) => [region[1], region]));

export const getCountries = () => COUNTRIES;

export const getStates = (countryName) => regionByCountry.get(countryName)?.[2] ?? [];

// Resolves to [] when there is no list for this place. Repeated calls reuse the
// already loaded file.
export const loadCities = async (countryName, stateName) => {
  if (!stateName) return [];
  const load = cityFiles[`./locations/cities/${regionByCountry.get(countryName)?.[0]}.json`];
  const states = (await load?.()) ?? {};
  return Object.hasOwn(states, stateName) ? states[stateName] : [];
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
