import mongoose from "mongoose";

// One record per photo sent to the image host. It proves who uploaded a photo
// and holds the host's delete link, which must never reach a browser other
// than a staff member's: whoever has it can delete the photo.
const imageUploadSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, unique: true },
    ownerType: { type: String, enum: ["member", "admin"], required: true },
    owner: { type: String, required: true, index: true }, // member email or admin id
    // Empty for photos from before uploads went through the server ("legacy").
    deleteUrl: { type: String, default: "", select: false },
    legacy: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.model("ImageUpload", imageUploadSchema);
