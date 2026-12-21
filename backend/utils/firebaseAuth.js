import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Verifies Firebase ID tokens with the already-installed `jsonwebtoken`
// against Google's published signing certificates, as documented at
// https://firebase.google.com/docs/auth/admin/verify-id-tokens (third-party
// JWT library section). No service-account credential is needed for this.
const CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

// The project id is public information (it ships in the frontend bundle), so
// falling back to the frontend's own variable is safe when both services share
// one set of environment variables.
const getProjectId = () => process.env.FIREBASE_PROJECT_ID || process.env.VITE_PROJECT_ID;

let certCache = { certs: null, expiresAt: 0 };

async function getCerts() {
  if (certCache.certs && Date.now() < certCache.expiresAt) return certCache.certs;

  const res = await fetch(CERTS_URL, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`Fetching Firebase certificates failed (${res.status})`);

  const maxAge = Number(/max-age=(\d+)/.exec(res.headers.get("cache-control") || "")?.[1]) || 3600;
  certCache = { certs: await res.json(), expiresAt: Date.now() + maxAge * 1000 };
  return certCache.certs;
}

export const normalizeEmail = (email) =>
  typeof email === "string" ? email.trim().toLowerCase() : "";

// Emails are stored lowercase now, but accounts created before that may still
// hold the casing the user typed, while Firebase always reports lowercase.
export async function findUserByEmail(email) {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;
  return (
    (await User.findOne({ email: normalized })) ||
    (await User.findOne({ email: normalized }).collation({ locale: "en", strength: 2 }))
  );
}

// Requires a valid Firebase session. Sets req.auth = { uid, email, emailVerified }.
export async function requireFirebaseAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Please log in to continue" });
  }

  const projectId = getProjectId();
  if (!projectId) {
    console.error("FIREBASE_PROJECT_ID is not set; member routes cannot verify sessions");
    return res.status(503).json({ message: "Sign-in is temporarily unavailable" });
  }

  let certs;
  try {
    certs = await getCerts();
  } catch (err) {
    console.error(err.message);
    return res.status(503).json({ message: "Sign-in is temporarily unavailable" });
  }

  try {
    const kid = jwt.decode(token, { complete: true })?.header?.kid;
    if (!kid || !Object.hasOwn(certs, kid)) throw new Error("Unknown signing key");

    const claims = jwt.verify(token, certs[kid], {
      algorithms: ["RS256"],
      audience: projectId,
      issuer: `https://securetoken.google.com/${projectId}`,
    });
    if (!claims.sub || !claims.email) throw new Error("Incomplete token");

    req.auth = {
      uid: claims.sub,
      email: normalizeEmail(claims.email),
      emailVerified: claims.email_verified === true,
    };
  } catch {
    return res.status(401).json({ message: "Your session has expired. Please log in again." });
  }
  next();
}

export const WRONG_ACCOUNT =
  "This sign-in does not match the account registered with this email. Use \"Forgot password\" to confirm the address is yours, or contact us.";

// An email in a Firebase token is only a claim until it is verified: if the
// original Firebase account is ever deleted, anybody could sign up again with
// the same address. So each record is tied to one Firebase account, and a
// different one is accepted only when Firebase has verified the address.
export async function ownsAccount(user, auth) {
  const { firebaseUid } = await User.findById(user._id).select("+firebaseUid").lean();
  if (firebaseUid === auth.uid) return true;
  if (firebaseUid && !auth.emailVerified) return false;
  const { matchedCount } = await User.updateOne(
    // Unchanged since it was read, so two first logins cannot both win.
    { _id: user._id, firebaseUid: firebaseUid ?? null },
    { $set: { firebaseUid: auth.uid } }
  );
  return matchedCount === 1 || ownsAccount(user, auth);
}

// Requires a completed registration. A Firebase account alone is not enough:
// anyone can create one for an address they do not own, whereas a User record
// only exists once the address was proven by OTP or by Google.
export const requireMember = [
  requireFirebaseAuth,
  async (req, res, next) => {
    const member = await findUserByEmail(req.auth.email);
    if (!member) {
      return res.status(403).json({ message: "Please finish creating your account first" });
    }
    if (!(await ownsAccount(member, req.auth))) {
      return res.status(403).json({ message: WRONG_ACCOUNT });
    }
    req.member = member;
    next();
  },
];

// For the Firebase-authenticated /adminDashboard pages.
export const requireSiteAdmin = [
  ...requireMember,
  (req, res, next) => {
    if (req.member.role !== "admin") {
      return res.status(403).json({ message: "Administrator access required" });
    }
    next();
  },
];

// For routes that still carry the owner's email in the URL.
export const requireOwnEmail = (req, res, next) => {
  if (normalizeEmail(req.params.email ?? req.query.email) !== req.auth.email) {
    return res.status(403).json({ message: "You can only access your own account" });
  }
  next();
};
