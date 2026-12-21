import crypto from "crypto";
import RateLimit from "../models/RateLimit.js";

// Fixed-window limiter per client IP, or per `key(req)` for signed-in callers. Counters live in MongoDB because the API
// runs serverless, where in-memory counters are not shared between instances.
// Only a hash of the IP or key is stored, and it expires with the window.
export const rateLimit = ({ name, max, windowMs, key = (req) => req.ip }) => async (req, res, next) => {
  const window = Math.floor(Date.now() / windowMs);
  const id = crypto.createHash("sha256").update(`${name}|${key(req)}|${window}`).digest("hex");
  const expiresAt = new Date((window + 1) * windowMs);

  const hit = () =>
    RateLimit.findOneAndUpdate(
      { _id: id },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
      { upsert: true, returnDocument: "after" }
    );
  // Two simultaneous first requests can race on the upsert; the loser retries.
  const { count } = await hit().catch((err) => {
    if (err.code === 11000) return hit();
    throw err;
  });

  if (count > max) {
    res.set("Retry-After", String(Math.ceil((expiresAt - Date.now()) / 1000)));
    return res.status(429).json({ message: "Too many requests. Please try again later." });
  }
  next();
};
