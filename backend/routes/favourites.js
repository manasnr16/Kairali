import express from "express";
import Biodata from "../models/Biodata.js";
import Favourite from "../models/Favourite.js";
import { requireMember } from "../utils/firebaseAuth.js";

const router = express.Router();

// GET /myfevorites -> the logged-in member's saved favourites, with
// details from the live biodata. `available` is false once it is no longer public.
router.get("/myfevorites", requireMember, async (req, res) => {
  const favourites = await Favourite.find({ Authemail: req.auth.email }).lean();
  const profiles = await Biodata.find({ bioId: { $in: favourites.map((f) => f.bioId) }, status: "active" })
    .select("bioId name presentDivision occupation")
    .lean();
  const byBioId = new Map(profiles.map((p) => [p.bioId, p]));
  res.send(
    favourites.map(({ _id, bioId }) => {
      const { name, presentDivision, occupation } = byBioId.get(bioId) || {};
      return { _id, bioId, name, presentDivision, occupation, available: byBioId.has(bioId) };
    })
  );
});

// POST /addfevorites { bioId } -> dedup on (bioId, Authemail)
router.post("/addfevorites", requireMember, async (req, res) => {
  const bioId = Number(req.body.bioId);
  const biodata = Number.isInteger(bioId) && (await Biodata.exists({ bioId, status: "active" }));
  if (!biodata) return res.status(404).json({ message: "This profile is no longer available" });

  const Authemail = req.auth.email;
  if (await Favourite.exists({ bioId, Authemail })) {
    return res.status(409).send({ message: "Already added to favourites" });
  }

  const favourite = await Favourite.create({ bioId, Authemail });
  res.status(201).send(favourite);
});

// DELETE /deletefevorite/:id
router.delete("/deletefevorite/:id", requireMember, async (req, res) => {
  const result = await Favourite.deleteOne({ _id: req.params.id, Authemail: req.auth.email });
  if (!result.deletedCount) return res.status(404).json({ message: "Favourite not found" });
  res.send(result);
});

export default router;
