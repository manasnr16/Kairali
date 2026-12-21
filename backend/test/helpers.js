import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

const PROJECT_ID = "kairali-test";
const KID = "test-key";
const CERTS_HOST = "https://www.googleapis.com/robot/v1/metadata/x509/";

const keys = crypto.generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});

// The external boundaries that are faked: Google's public signing keys (the
// tokens themselves are really signed and really verified) and the image host.
export const imageHost = { uploads: [], online: new Set(), fail: false };
async function fakeImageHost(url, { method, body }) {
  const { hostname, searchParams } = new URL(url);
  if (hostname === "i.ibb.co") return new Response(null, { status: imageHost.online.has(url) ? 200 : 404 });
  if (imageHost.fail) return Response.json({ success: false }, { status: 400 });
  const n = imageHost.uploads.length + 1;
  const display_url = `https://i.ibb.co/test/${n}.png`;
  imageHost.uploads.push({ method, key: searchParams.get("key"), file: body.get("image"), url: display_url });
  imageHost.online.add(display_url);
  return Response.json({ success: true, data: { display_url, delete_url: `https://ibb.co/test${n}/secret${n}` } });
}

// Firebase's password check: email -> password of each fake account.
export const firebasePasswords = new Map();
function fakePasswordCheck(url, { body }) {
  if (new URL(url).searchParams.get("key") !== "test-api-key") return Response.json({ error: { message: "API_KEY_INVALID" } }, { status: 400 });
  const { email, password } = JSON.parse(body);
  if (firebasePasswords.get(email) === password) return Response.json({ email });
  return Response.json({ error: { message: "INVALID_LOGIN_CREDENTIALS" } }, { status: 400 });
}

const realFetch = globalThis.fetch;
globalThis.fetch = (url, options) => {
  if (String(url).startsWith(CERTS_HOST)) return Promise.resolve(Response.json({ [KID]: keys.publicKey }));
  if (/^https:\/\/(api\.imgbb\.com|i\.ibb\.co)\//.test(url)) return fakeImageHost(String(url), options);
  if (String(url).startsWith("https://identitytoolkit.googleapis.com/")) return Promise.resolve(fakePasswordCheck(String(url), options));
  return realFetch(url, options);
};

export const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(100)]);

export function makeToken(email, { claims = {}, options = {}, key = keys.privateKey } = {}) {
  return jwt.sign({ email, email_verified: false, ...claims }, key, {
    algorithm: "RS256",
    keyid: KID,
    subject: `uid-${email}`,
    audience: PROJECT_ID,
    issuer: `https://securetoken.google.com/${PROJECT_ID}`,
    expiresIn: "1h",
    ...options,
  });
}

// Starts a real MongoDB plus the real Express app on a free port.
export async function startApi({ smtp } = {}) {
  const mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri("kairali-test");
  process.env.FIREBASE_PROJECT_ID = PROJECT_ID;
  process.env.ADMIN_JWT_SECRET = "test-secret";
  process.env.FIREBASE_API_KEY = "test-api-key";
  // Empty (not deleted) so dotenv cannot fill them in from a developer's .env.
  process.env.SMTP_EMAIL = "";
  process.env.SMTP_PASSWORD = "";
  Object.assign(process.env, smtp);
  process.env.IMGBB_API_KEY = "test-imgbb-key";

  const { default: app } = await import("../app.js");
  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}/api`;

  const api = async (method, path, { body, token, raw, type = "application/json" } = {}) => {
    const res = await realFetch(base + path, {
      method,
      headers: {
        "Content-Type": type,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
    });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null, text };
  };

  const stop = async () => {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    await mongo.stop();
  };
  return { api, stop, mongoUri: process.env.MONGODB_URI };
}

export const yearsAgo = (years, dayOffset = 0) => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - years);
  d.setDate(d.getDate() + dayOffset);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const validProfile = (overrides = {}) => ({
  biodataType: "Female", name: "Test Member", mobile: "+919876543210", dob: "1995-05-05",
  height: "5 ft 4 in", occupation: "Doctor", fatherName: "Father", motherName: "Mother",
  nativeCountry: "India", nativeState: "Kerala", nativeDistrict: "Kollam",
  currentCountry: "India", currentState: "Kerala", currentDistrict: "Ernakulam", currentCity: "Kochi",
  preferredAgeMin: 25, preferredAgeMax: 35, maritalStatus: "Divorced",
  images: ["https://img.test/1.jpg"],
  ...overrides,
});
