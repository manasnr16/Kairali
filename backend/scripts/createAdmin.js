// One-off CLI to create a /admin control-panel account, or to change its
// password. There is no public signup route for admins on purpose.
//
// Usage:
//   node scripts/createAdmin.js <username> [--name "<Display Name>"]
//
// The password is asked for, never given as an argument, because arguments end
// up in the shell history. For automation, set ADMIN_PASSWORD instead.
//
// Running it for an existing username changes that password and immediately ends
// all of that admin's sessions.
import "dotenv/config";
import readline from "node:readline";
import { parseArgs } from "node:util";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Admin from "../models/Admin.js";

const MIN_LENGTH = 8;
const USAGE = 'Usage: node scripts/createAdmin.js <username> [--name "<Display Name>"]';

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
    rl._writeToOutput = () => {}; // do not echo what is typed
  });
}

async function readPassword() {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
  if (!process.stdin.isTTY) throw new Error("Run this in a terminal, or set ADMIN_PASSWORD");
  const password = await askHidden("New password (not shown): ");
  if (password !== (await askHidden("Repeat the password: "))) throw new Error("The passwords do not match");
  return password;
}

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { name: { type: "string" } } });
  // Also catches the old form that had the password as the second argument.
  if (positionals.length !== 1) throw new Error(`${USAGE}\nDo not put the password on the command line.`);
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not set. Put it in backend/.env (copy it from your hosting settings) and run this again.");
  }

  const password = await readPassword();
  if (password.length < MIN_LENGTH) throw new Error(`The password must have at least ${MIN_LENGTH} characters`);
  if (Buffer.byteLength(password) > 72) throw new Error("The password must not be longer than 72 bytes"); // bcrypt ignores the rest

  await mongoose.connect(process.env.MONGODB_URI);
  const username = positionals[0].toLowerCase().trim();
  const existing = await Admin.findOne({ username });
  const admin = existing || new Admin({ username, name: "Admin" });
  if (values.name) admin.name = values.name;
  admin.passwordHash = await bcrypt.hash(password, 12);
  admin.passwordChangedAt = new Date();
  await admin.save();

  console.log(existing
    ? `Password changed for ${admin.username}. Existing sessions have been ended.`
    : `Admin created: ${admin.username} (${admin.name})`);
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
