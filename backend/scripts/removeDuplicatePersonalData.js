// Removes old copies of members' personal data from the premiummembers,
// favourites and contactrequests collections. The app reads the biodata itself.
//
//   node scripts/removeDuplicatePersonalData.js                  report only
//   node scripts/removeDuplicatePersonalData.js --apply <file>   back up to <file>, then remove
//   node scripts/removeDuplicatePersonalData.js --restore <file> put the removed data back
//
// Run it after the new version is deployed, on staging first, and take a normal
// database backup as well. <file> contains personal data: keep it outside the
// project folder, restrict access, and delete it once you are satisfied.
import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { applyCleanup, planCleanup, restoreBackup, writeBackup } from "../utils/duplicateData.js";

const [mode, file] = process.argv.slice(2);
const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

async function main() {
  if (mode && !(["--apply", "--restore"].includes(mode) && file)) {
    throw new Error("Usage: removeDuplicatePersonalData.js [--apply <backup file> | --restore <backup file>]");
  }
  if (mode === "--apply" && !path.relative(project, path.resolve(file)).startsWith("..") && !path.isAbsolute(path.relative(project, path.resolve(file)))) {
    throw new Error("Choose a backup file outside the project folder, so it can never be deployed or committed");
  }
  await mongoose.connect(process.env.MONGODB_URI);
  const { db } = mongoose.connection;
  console.log(`Database: ${db.databaseName}`);

  if (mode === "--restore") {
    console.log("Documents restored:", await restoreBackup(db, file));
    return;
  }

  const plan = await planCleanup(db);
  plan.forEach(({ name, total, safe, skipped, fields }) => {
    console.log(`${name}: ${safe.length} of ${total} documents hold copies${fields.length ? ` (${fields.join(", ")})` : ""}`);
    if (skipped.length) console.log(`  left alone, no matching biodata: ${skipped.join(", ")}`);
  });
  if (mode !== "--apply") return console.log("Nothing was changed.");

  await writeBackup(file, plan);
  console.log(`Backup written and verified: ${file}`);
  console.log("Documents cleaned:", await applyCleanup(db, plan));
}

main()
  .catch((err) => {
    console.error(`Stopped: ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
