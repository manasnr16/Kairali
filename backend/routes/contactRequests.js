import express from "express";
import Biodata from "../models/Biodata.js";
import ContactRequest from "../models/ContactRequest.js";
import { requireMember, requireSiteAdmin } from "../utils/firebaseAuth.js";

const router = express.Router();

// GET /all-contact-request -> every request (admin "Approve Contacts" page)
router.get("/all-contact-request", requireSiteAdmin, async (req, res) => {
  const requests = await ContactRequest.find().select("-requestMobile").sort({ createdAt: -1 });
  res.send(requests);
});

// GET /my-contact-requests -> requests made BY the logged-in member, each with
// the requested profile's name and, once approved, its contact details.
router.get("/my-contact-requests", requireMember, async (req, res) => {
  const requests = await ContactRequest.find({ requestEmail: req.auth.email })
    .sort({ createdAt: -1 })
    .lean();
  const profiles = await Biodata.find({
    bioId: { $in: requests.map((r) => r.biodataId).filter((id) => id != null) },
    status: "active",
  })
    .select("bioId name mobile email")
    .lean();
  const byBioId = new Map(profiles.map((p) => [p.bioId, p]));

  res.json(
    requests.map(({ _id, biodataId, status, createdAt }) => {
      const profile = byBioId.get(biodataId);
      const contact =
        profile && status === "approved" ? { mobile: profile.mobile, email: profile.email } : null;
      return { _id, biodataId, status, createdAt, name: profile?.name || null, available: !!profile, contact };
    })
  );
});

// POST /contact-requests { biodataId } -> create a new request (payment
// currently skipped in dev). The requester is always the logged-in member.
router.post("/contact-requests", requireMember, async (req, res) => {
  const biodataId = Number(req.body.biodataId);
  if (!Number.isInteger(biodataId)) return res.status(400).json({ message: "A valid biodataId is required" });

  const own = await Biodata.findOne({ email: req.auth.email }).lean();
  if (!own) {
    return res.status(400).json({ message: "Please create your biodata before requesting contact details" });
  }
  if (own.status === "blacklisted") {
    return res.status(403).json({ message: "Your profile cannot send contact requests" });
  }
  if (own.bioId === biodataId) return res.status(400).json({ message: "This is your own biodata" });

  if (!(await Biodata.exists({ bioId: biodataId, status: "active" }))) {
    return res.status(404).json({ message: "This profile is no longer available" });
  }
  if (await ContactRequest.exists({ biodataId, requestBioId: own.bioId })) {
    return res.status(409).send({ message: "Contact already requested" });
  }

  const request = await ContactRequest.create({
    biodataId,
    requestBioId: own.bioId,
    requestEmail: req.auth.email,
    requestName: own.name,
    transactionId: "free-during-dev",
    status: "pending",
  });
  res.status(201).send(request);
});

// PATCH /approve-contact/:id
router.patch("/approve-contact/:id", requireSiteAdmin, async (req, res) => {
  const result = await ContactRequest.updateOne(
    { _id: req.params.id },
    { $set: { status: "approved" } }
  );
  res.send(result);
});

// DELETE /all-contact-request/:id -> members can withdraw only their own requests
router.delete("/all-contact-request/:id", requireMember, async (req, res) => {
  const query = { _id: req.params.id };
  if (req.member.role !== "admin") query.requestEmail = req.auth.email;

  const result = await ContactRequest.deleteOne(query);
  if (!result.deletedCount) return res.status(404).json({ message: "Request not found" });
  res.send(result);
});

export default router;
