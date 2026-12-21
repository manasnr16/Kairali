import Biodata from "../models/Biodata.js";
import ImageUpload from "../models/ImageUpload.js";
import SuccessStory from "../models/SuccessStory.js";

// Everything that talks to the image host (imgbb), plus the rules on who may
// use or delete a photo. The API key exists only here, in IMGBB_API_KEY.

// Keep in sync with IMAGE_RULES in frontend/src/data/biodataOptions.js.
// Must stay below the 4.5 MB request limit of Vercel functions.
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

// An abandoned or removed photo is offered for deletion only after this time,
// so one that is still sitting in somebody's unsaved form is left alone.
export const UNUSED_AFTER_MS = 24 * 60 * 60 * 1000;

// Looks at the actual bytes: the declared type and the file name prove nothing.
export function detectImageType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buffer.toString("latin1", 0, 4) === "RIFF" && buffer.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  return null;
}

export const uploadsConfigured = () => !!process.env.IMGBB_API_KEY;

const isHttps = (value) => typeof value === "string" && /^https:\/\/\S+$/.test(value);

// Returns { url, deleteUrl }. Errors never contain the request URL (it holds the key).
async function sendToHost(buffer, type) {
  const form = new FormData();
  form.append("image", new Blob([buffer], { type }), `photo.${type.split("/")[1]}`);

  const res = await fetch(
    `https://api.imgbb.com/1/upload?key=${encodeURIComponent(process.env.IMGBB_API_KEY)}`,
    { method: "POST", body: form, signal: AbortSignal.timeout(30_000) }
  );
  const body = await res.json().catch(() => null);
  const url = body?.data?.display_url;
  if (!res.ok || !body?.success || !isHttps(url)) throw new Error(`image host answered ${res.status}`);
  return { url, deleteUrl: isHttps(body.data.delete_url) ? body.data.delete_url : "" };
}

export async function storeImage(buffer, type, { ownerType, owner }) {
  const { url, deleteUrl } = await sendToHost(buffer, type);
  await ImageUpload.create({ url, deleteUrl, ownerType, owner });
  return url;
}

// Photos may be attached only by whoever uploaded them. Photos already on the
// record being edited (`current`) stay valid, which covers everything uploaded
// before ownership was recorded. Returns true when all `urls` are allowed.
export async function mayUseImages(urls, { ownerType, owner, current = [] }) {
  const added = urls.filter((url) => !current.includes(url));
  if (!added.length) return true;
  const owned = await ImageUpload.countDocuments({
    url: { $in: added }, ownerType, deletedAt: null, legacy: false,
    // Staff work on the same profiles together, so they share their uploads.
    ...(ownerType === "member" ? { owner } : {}),
  });
  return owned === new Set(added).size;
}

export const profileImages = (biodata) =>
  [...new Set([...(biodata?.images || []), biodata?.profileImage].filter(Boolean))];

// Photos from before uploads were recorded have no ImageUpload. Note them when
// they leave a profile, so staff know there is a stored copy to delete.
export async function noteRemovedLegacyImages(before, after, { ownerType, owner }) {
  const removed = before.filter((url) => isHttps(url) && !after.includes(url));
  await Promise.all(
    removed.map((url) =>
      ImageUpload.updateOne(
        { url },
        { $setOnInsert: { ownerType, owner, legacy: true } },
        { upsert: true }
      ).catch((err) => {
        if (err.code !== 11000) throw err;
      })
    )
  );
}

// Is the photo shown anywhere? Checked against the live records every time
// instead of keeping a flag that could drift.
export async function isImageInUse(url) {
  return !!(
    (await Biodata.exists({ $or: [{ images: url }, { profileImage: url }] })) ||
    (await SuccessStory.exists({ coupleImage: url }))
  );
}

// Recorded photos that no profile or story uses any more, oldest first.
export async function findUnusedImages() {
  const uploads = await ImageUpload.find({
    deletedAt: null,
    // A legacy record is created at the moment of removal, when the form is saved.
    $or: [{ legacy: true }, { createdAt: { $lt: new Date(Date.now() - UNUSED_AFTER_MS) } }],
  })
    .select("+deleteUrl")
    .sort({ createdAt: 1 })
    .lean();
  const urls = uploads.map((u) => u.url);

  const [profiles, stories] = await Promise.all([
    Biodata.find({ $or: [{ images: { $in: urls } }, { profileImage: { $in: urls } }] })
      .select("images profileImage").lean(),
    SuccessStory.find({ coupleImage: { $in: urls } }).select("coupleImage").lean(),
  ]);
  const used = new Set([...profiles.flatMap(profileImages), ...stories.map((s) => s.coupleImage)]);
  return uploads.filter((u) => !used.has(u.url));
}

// Asks the host whether the photo is really gone. Only imgbb addresses are
// requested, so this cannot be used to probe other servers.
export async function isGoneFromHost(url) {
  const { hostname, protocol } = new URL(url);
  if (protocol !== "https:" || hostname !== "i.ibb.co") return null; // cannot tell
  const res = await fetch(url, {
    method: "HEAD", redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(10_000),
  });
  return res.status === 404 || res.status === 410;
}
