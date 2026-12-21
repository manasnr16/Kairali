// Turns the `country-state-city` package into small files the site can load on
// demand. Run `npm run build:locations` after updating that package (keep its
// version the same as in the backend, which validates states against it).
//
//   src/data/locations/regions.json    [["IN", "India", ["Kerala", ...]], ...]
//   src/data/locations/cities/IN.json  { "Kerala": ["Kochi", ...], ... }
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const assets = "country-state-city/lib/assets";
const countries = require(`${assets}/country.json`);
const states = require(`${assets}/state.json`);
const cities = require(`${assets}/city.json`); // [name, countryCode, stateCode, latitude, longitude]

const out = new URL("../src/data/locations/", import.meta.url);
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(new URL("cities/", out), { recursive: true });

const byName = (a, b) => (a < b ? -1 : a > b ? 1 : 0); // same order as the package itself

const citiesByState = new Map();
for (const [name, countryCode, stateCode] of cities) {
  const key = `${countryCode}-${stateCode}`;
  if (!citiesByState.has(key)) citiesByState.set(key, new Set());
  citiesByState.get(key).add(name);
}

const regions = countries.map(({ name, isoCode }) => {
  const own = states.filter((s) => s.countryCode === isoCode);
  const byState = {};
  for (const state of own) {
    const list = citiesByState.get(`${isoCode}-${state.isoCode}`);
    if (list && !byState[state.name]) byState[state.name] = [...list].sort(byName);
  }
  if (Object.keys(byState).length) {
    fs.writeFileSync(new URL(`cities/${isoCode}.json`, out), JSON.stringify(byState));
  }
  return [isoCode, name, [...new Set(own.map((s) => s.name))].sort(byName)];
});
fs.writeFileSync(new URL("regions.json", out), JSON.stringify(regions));
console.log(`${regions.length} countries, ${fs.readdirSync(new URL("cities/", out)).length} city files`);
