import express from "express";
import mongoose from "mongoose";
import Biodata from "../models/Biodata.js";
import SuccessStory, { PUBLIC_STORIES } from "../models/SuccessStory.js";
import { requireMember, requireSiteAdmin } from "../utils/firebaseAuth.js";
import { mayUseImages } from "../utils/imageStore.js";

const router = express.Router();

const PUBLIC_FIELDS = "selfId partnerId title coupleImage marriageDate rating story createdAt";

// GET /success-story -> published stories
router.get("/success-story", async (req, res) => {
  const stories = await SuccessStory.find(PUBLIC_STORIES).select(PUBLIC_FIELDS).sort({ createdAt: -1 });
  res.send(stories);
});

// GET /success-story/:storyId -> single published story
router.get("/success-story/:storyId", async (req, res) => {
  const { storyId } = req.params;
  const story = mongoose.isValidObjectId(storyId) &&
    (await SuccessStory.findOne({ _id: storyId, ...PUBLIC_STORIES }).select(PUBLIC_FIELDS));
  if (!story) return res.status(404).send({ message: "Story not found" });
  res.send(story);
});

// POST /success-story -> submit a story as the logged-in member. It stays
// hidden until an admin approves it.
router.post("/success-story", requireMember, async (req, res) => {
  const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
  const title = text(req.body.title, 150);
  const story = text(req.body.story, 5000);
  const coupleImage = text(req.body.coupleImage, 500);
  const marriageDate = text(req.body.marriageDate, 30);
  const partnerId = Number(req.body.partnerId);
  const rating = Number(req.body.rating);

  const own = await Biodata.findOne({ email: req.auth.email }).select("bioId").lean();
  let message = "";
  if (!own) message = "Please create your biodata first";
  else if (!title || !story) message = "A title and your story are required";
  else if (!/^https:\/\/\S+$/.test(coupleImage)) message = "A couple photo is required";
  else if (Number.isNaN(Date.parse(marriageDate)) || new Date(marriageDate) > new Date()) {
    message = "Marriage date must be a valid date that is not in the future";
  } else if (!Number.isInteger(partnerId) || partnerId < 1 || partnerId === own.bioId) {
    message = "Enter your partner's biodata ID";
  } else if (!Number.isInteger(rating) || rating < 1 || rating > 5) message = "Rating must be from 1 to 5";
  if (message) return res.status(400).json({ message });

  if (!(await mayUseImages([coupleImage], { ownerType: "member", owner: req.auth.email }))) {
    return res.status(400).json({ message: "The couple photo could not be verified as yours. Please upload it again." });
  }
  if (await SuccessStory.exists({ selfId: own.bioId, status: "pending" })) {
    return res.status(409).json({ message: "You already have a story waiting for review" });
  }

  const created = await SuccessStory.create({
    selfId: own.bioId, partnerId, title, story, coupleImage, marriageDate, rating, status: "pending",
  });
  res.status(201).send(created);
});

// GET /manage-success-stories?status= -> every story with both members' names,
// so the admin can check the couple before publishing. No status = published
// before moderation existed, reported as "approved".
router.get("/manage-success-stories", requireSiteAdmin, async (req, res) => {
  const { status } = req.query;
  const query = status === "approved" ? PUBLIC_STORIES
    : ["pending", "rejected"].includes(status) ? { status } : {};
  const stories = await SuccessStory.find(query).sort({ createdAt: -1 }).lean();

  const bioIds = stories.flatMap((s) => [s.selfId, s.partnerId]).filter((id) => id != null);
  const people = await Biodata.find({ bioId: { $in: bioIds } }).select("bioId name").lean();
  const names = new Map(people.map((p) => [p.bioId, p.name]));
  res.json(
    stories.map((s) => ({
      ...s, status: s.status || "approved",
      selfName: names.get(s.selfId) || null, partnerName: names.get(s.partnerId) || null,
    }))
  );
});

// PATCH /success-story/:storyId/status { status: "approved" | "rejected" }
router.patch("/success-story/:storyId/status", requireSiteAdmin, async (req, res) => {
  const { status } = req.body || {};
  if (!["approved", "rejected"].includes(status)) {
    return res.status(400).json({ message: "status must be approved or rejected" });
  }
  const story = await SuccessStory.findByIdAndUpdate(
    req.params.storyId,
    { $set: { status, reviewedBy: req.auth.email, reviewedAt: new Date() } },
    { returnDocument: "after" }
  );
  if (!story) return res.status(404).json({ message: "Story not found" });
  res.json({ _id: story._id, status: story.status });
});

export default router;
