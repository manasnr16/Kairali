import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";

const TOKEN_TTL = "8h";

function getSecret() {
  const secret = process.env.ADMIN_JWT_SECRET;
  if (!secret) {
    throw new Error("ADMIN_JWT_SECRET is not set in the environment");
  }
  return secret;
}

export function signAdminToken(admin) {
  return jwt.sign(
    { sub: admin._id.toString(), username: admin.username, role: admin.role },
    getSecret(),
    { expiresIn: TOKEN_TTL }
  );
}

// Protects every /admin/* route below it. Expects "Authorization: Bearer <token>".
// The account is looked up every time, so deleting an admin or changing a
// password ends existing sessions at once instead of after the token expires.
export async function requireAdminAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Admin authentication required" });
  }

  const secret = getSecret();
  const invalid = () => res.status(401).json({ message: "Invalid or expired admin session" });
  let claims;
  try {
    claims = jwt.verify(token, secret, { algorithms: ["HS256"] });
  } catch {
    return invalid();
  }

  const admin = await Admin.findById(claims.sub).select("username role passwordChangedAt").lean();
  // `iat` is in whole seconds.
  const changedAt = Math.floor((admin?.passwordChangedAt?.getTime() || 0) / 1000);
  if (!admin || claims.iat < changedAt) return invalid();

  req.admin = { sub: String(admin._id), username: admin.username, role: admin.role };
  next();
}
