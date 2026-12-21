// Lists the website accounts (Firebase login) that have the admin role, or
// takes the role away from one. Changes apply to the next request.
//
//   node scripts/siteAdmins.js                  list
//   node scripts/siteAdmins.js --revoke <email> back to an ordinary member
import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/User.js";
import { findUserByEmail } from "../utils/firebaseAuth.js";

async function main() {
  const [mode, email] = process.argv.slice(2);
  if (mode && !(mode === "--revoke" && email)) throw new Error("Usage: node scripts/siteAdmins.js [--revoke <email>]");
  await mongoose.connect(process.env.MONGODB_URI);

  if (mode === "--revoke") {
    const user = await findUserByEmail(email);
    if (user?.role !== "admin") throw new Error("That account is not an admin");
    await User.updateOne({ _id: user._id }, { $set: { role: "user" } });
    console.log("Admin role removed.");
  }
  const admins = await User.find({ role: "admin" }).select("email name").lean();
  console.log(`Website admins (${admins.length}):`);
  admins.forEach((a) => console.log(`  ${a.email}  ${a.name || ""}`));
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
