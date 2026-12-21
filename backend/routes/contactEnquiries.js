import express from "express";
import crypto from "crypto";
import ContactEnquiry from "../models/ContactEnquiry.js";
import { rateLimit } from "../utils/rateLimit.js";
import { sendEnquiryNotification } from "../utils/mailer.js";

const router = express.Router();

// Keep in sync with ENQUIRY_LIMITS in frontend/src/Utils/validateEnquiry.js.
const MAX_NAME = 100;
const MAX_EMAIL = 254;
const MIN_MESSAGE = 10;
const MAX_MESSAGE = 2000;

const text = (value) => (typeof value === "string" ? value.trim() : "");

function validateEnquiry(body) {
  const name = text(body?.name);
  const email = text(body?.email).toLowerCase();
  const message = text(body?.message);
  const errors = {};

  if (!name) errors.name = "Please enter your name";
  else if (name.length > MAX_NAME) errors.name = `Name must be ${MAX_NAME} characters or fewer`;

  if (!email) errors.email = "Please enter your email";
  else if (email.length > MAX_EMAIL || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Please enter a valid email address";
  }

  if (!message) errors.message = "Please enter your message";
  else if (message.length < MIN_MESSAGE) errors.message = `Message must be at least ${MIN_MESSAGE} characters`;
  else if (message.length > MAX_MESSAGE) errors.message = `Message must be ${MAX_MESSAGE} characters or fewer`;

  return { data: { name, email, message }, errors };
}

// POST /contact-enquiries -> save a "Get in Touch" message. Staff read them at
// /admin/dashboard/enquiries; an email alert is also sent when SMTP is set up.
router.post(
  "/contact-enquiries",
  rateLimit({ name: "contact", max: 10, windowMs: 60 * 60 * 1000 }),
  async (req, res) => {
    const { data, errors } = validateEnquiry(req.body);
    if (Object.keys(errors).length) {
      return res.status(400).json({ message: Object.values(errors)[0], errors });
    }

    const day = new Date().toISOString().slice(0, 10);
    const dedupeKey = crypto
      .createHash("sha256")
      .update(JSON.stringify([data.email, data.message, day]))
      .digest("hex");

    try {
      await ContactEnquiry.create({ ...data, dedupeKey });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({ message: "We have already received this message. Thank you!" });
      }
      throw err;
    }

    // The enquiry is safely stored at this point, so a mail problem must not
    // turn into a failure for the customer.
    try {
      await sendEnquiryNotification(data);
    } catch (err) {
      console.error("Enquiry notification email failed:", err.code || err.name);
    }

    res.status(201).json({ success: true, message: "Your message has been received" });
  }
);

export default router;
