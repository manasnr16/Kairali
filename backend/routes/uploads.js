import express from "express";
import { requireMember } from "../utils/firebaseAuth.js";
import { requireAdminAuth } from "../utils/adminAuth.js";
import { rateLimit } from "../utils/rateLimit.js";
import { MAX_IMAGE_BYTES, detectImageType, storeImage, uploadsConfigured } from "../utils/imageStore.js";

const router = express.Router();

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const readImage = express.raw({ type: ALLOWED, limit: MAX_IMAGE_BYTES });

// The photo is the raw request body; its Content-Type is the image type.
const receive = (getOwner) => [
  (req, res, next) =>
    readImage(req, res, (err) => {
      if (err?.type === "entity.too.large") {
        return res.status(413).json({ message: `Photos must be ${MAX_IMAGE_BYTES / 1024 / 1024} MB or smaller` });
      }
      next(err);
    }),
  async (req, res) => {
    const type = detectImageType(req.body);
    if (!type) return res.status(415).json({ message: "Only JPG, PNG or WEBP images are allowed" });
    if (!uploadsConfigured()) {
      console.error("IMGBB_API_KEY is not set; photos cannot be uploaded");
      return res.status(503).json({ message: "Photo uploads are not available right now" });
    }
    let url;
    try {
      url = await storeImage(req.body, type, getOwner(req));
    } catch (err) {
      console.error("Photo upload failed:", err.message);
      return res.status(502).json({ message: "Upload failed. Please retry." });
    }
    res.status(201).json({ url });
  },
];

// Access and limits are checked before the photo is read.
router.post(
  "/uploads",
  requireMember,
  rateLimit({ name: "upload", max: 30, windowMs: 60 * 60 * 1000, key: (req) => req.auth.email }),
  receive((req) => ({ ownerType: "member", owner: req.auth.email }))
);

router.post(
  "/admin/uploads",
  requireAdminAuth,
  rateLimit({ name: "admin-upload", max: 200, windowMs: 60 * 60 * 1000, key: (req) => req.admin.sub }),
  receive((req) => ({ ownerType: "admin", owner: req.admin.sub }))
);

export default router;
