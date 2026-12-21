import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import mongoose from "mongoose";

const { EJSON } = mongoose.mongo.BSON;

// Collections that hold copies of a member's biodata, and what each document
// really needs. `keep` is an allowlist, because old premium documents contain
// the whole biodata under any field name. `hasReference` guards documents that
// could not be linked back to a biodata without the copied data.
const COLLECTIONS = [
  {
    name: "premiummembers",
    keep: ["_id", "__v", "bioId", "planType", "createdAt", "updatedAt"],
    hasReference: (doc) => typeof doc.bioId === "number",
  },
  { name: "favourites", drop: ["name", "presentDivision", "occupation"], hasReference: (doc) => typeof doc.bioId === "number" },
  { name: "contactrequests", drop: ["requestMobile"], hasReference: (doc) => typeof doc.requestBioId === "number" },
];

const extraFields = (rule, doc) =>
  Object.keys(doc).filter((field) => (rule.keep ? !rule.keep.includes(field) : rule.drop.includes(field)));

// Finds the copies. Changes nothing.
export async function planCleanup(db) {
  const plan = [];
  for (const rule of COLLECTIONS) {
    const docs = await db.collection(rule.name).find().toArray();
    const affected = docs.filter((doc) => extraFields(rule, doc).length);
    const bioIds = new Set(
      (await db.collection("biodatas").find({}, { projection: { bioId: 1 } }).toArray()).map((b) => b.bioId)
    );
    const refOf = (doc) => (rule.name === "contactrequests" ? doc.requestBioId : doc.bioId);
    // A copy whose biodata no longer exists is the only copy left: a person decides.
    const safe = affected.filter((doc) => rule.hasReference(doc) && bioIds.has(refOf(doc)));
    plan.push({
      name: rule.name, rule, total: docs.length, safe,
      skipped: affected.filter((doc) => !safe.includes(doc)).map((doc) => String(doc._id)),
      fields: [...new Set(safe.flatMap((doc) => extraFields(rule, doc)))].sort(),
    });
  }
  return plan;
}

const digest = (text) => createHash("sha256").update(text).digest("hex");

// Writes the complete original documents, then reads the file back to prove it.
export async function writeBackup(file, plan) {
  const data = EJSON.stringify(Object.fromEntries(plan.map((p) => [p.name, p.safe])), { relaxed: false });
  const text = JSON.stringify({ format: 1, createdAt: new Date().toISOString(), sha256: digest(data), data });
  await fs.writeFile(file, text, { flag: "wx", mode: 0o600 }); // never overwrites a backup
  await readBackup(file);
}

export async function readBackup(file) {
  const { data, sha256 } = JSON.parse(await fs.readFile(file, "utf8"));
  if (typeof data !== "string" || digest(data) !== sha256) throw new Error("The backup file is damaged");
  return EJSON.parse(data, { relaxed: false });
}

export async function applyCleanup(db, plan) {
  const changed = {};
  for (const { name, rule, safe } of plan) {
    changed[name] = 0;
    for (const doc of safe) {
      const unset = Object.fromEntries(extraFields(rule, doc).map((field) => [field, ""]));
      changed[name] += (await db.collection(name).updateOne({ _id: doc._id }, { $unset: unset })).modifiedCount;
    }
  }
  return changed;
}

// Puts back only the removed fields, so changes made since then (a new plan, an
// approval) survive. Documents deleted since then stay deleted.
export async function restoreBackup(db, file) {
  const backup = await readBackup(file);
  const restored = {};
  for (const rule of COLLECTIONS) {
    restored[rule.name] = 0;
    for (const doc of backup[rule.name] || []) {
      const set = Object.fromEntries(extraFields(rule, doc).map((field) => [field, doc[field]]));
      restored[rule.name] += (await db.collection(rule.name).updateOne({ _id: doc._id }, { $set: set })).matchedCount;
    }
  }
  return restored;
}
