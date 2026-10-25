import { useRef, useState } from "react";
import { toast } from "react-toastify";
import { FaTimes, FaArrowUp, FaArrowDown, FaStar, FaRedo, FaCloudUploadAlt } from "react-icons/fa";
import { IMAGE_RULES } from "../data/biodataOptions";

let nextTempId = 0;

// Controlled multi-image picker. `images` is an array of hosted URLs and the
// first one is used as the profile's main photo. Supports drag-and-drop,
// reordering, a primary-photo picker, and retrying a failed upload — all
// still going through the existing `uploadImage` (imgbb) helper, no new
// storage dependency.
const ProfileImagesField = ({ images = [], onChange, uploadImage, uploading, minImages = IMAGE_RULES.min }) => {
  const { max, maxSizeMB, accept } = IMAGE_RULES;
  const [pending, setPending] = useState([]); // [{ id, file, status: "uploading"|"error", error }]
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);

  const roomLeft = max - images.length - pending.length;

  const uploadOne = async (entry) => {
    try {
      const url = await uploadImage(entry.file);
      if (!url) throw new Error("Upload failed");
      setPending((prev) => prev.filter((p) => p.id !== entry.id));
      onChange([...images, url]);
    } catch {
      setPending((prev) => prev.map((p) => (p.id === entry.id ? { ...p, status: "error", error: "Upload failed" } : p)));
    }
  };

  const addFiles = (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    const room = max - images.length - pending.length;
    if (room <= 0) {
      toast.error(`You can upload at most ${max} images.`);
      return;
    }

    const valid = [];
    for (const file of files) {
      if (!accept.includes(file.type)) {
        toast.error(`${file.name}: only JPG, PNG or WEBP images are allowed.`);
      } else if (file.size > maxSizeMB * 1024 * 1024) {
        toast.error(`${file.name}: larger than ${maxSizeMB} MB.`);
      } else {
        valid.push(file);
      }
    }

    if (valid.length > room) {
      toast.error(`Only ${room} more image${room === 1 ? "" : "s"} allowed (max ${max}). Extra files were skipped.`);
    }

    const accepted = valid.slice(0, room).map((file) => ({ id: ++nextTempId, file, status: "uploading" }));
    if (!accepted.length) return;
    setPending((prev) => [...prev, ...accepted]);
    accepted.forEach(uploadOne);
  };

  const retry = (entry) => {
    setPending((prev) => prev.map((p) => (p.id === entry.id ? { ...p, status: "uploading", error: null } : p)));
    uploadOne(entry);
  };

  const dismiss = (id) => setPending((prev) => prev.filter((p) => p.id !== id));
  const remove = (index) => onChange(images.filter((_, i) => i !== index));
  const setPrimary = (index) => {
    if (index === 0) return;
    const next = [...images];
    const [chosen] = next.splice(index, 1);
    onChange([chosen, ...next]);
  };
  const move = (index, dir) => {
    const target = index + dir;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    addFiles(e.dataTransfer.files);
  };

  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        className={`flex flex-col items-center justify-center gap-2 border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition ${
          dragOver ? "border-gold bg-gold/10" : "border-gray-300 hover:border-gold"
        } ${roomLeft <= 0 ? "opacity-60 pointer-events-none" : ""}`}
      >
        <FaCloudUploadAlt className="text-2xl text-gray-400" />
        <p className="text-sm text-gray-600">
          Drag and drop images here, or click to browse. {minImages === max ? `Upload ${max}` : `Upload ${minImages} to ${max}`}{" "}
          {max === 1 ? "image" : "images"} (JPG, PNG or WEBP, up to {maxSizeMB} MB each). The first image is the main profile photo.
        </p>
        <p className="text-xs text-gray-500">{images.length}/{max} added</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={accept.join(",")}
          onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }}
          disabled={uploading || roomLeft <= 0}
          className="hidden"
        />
      </div>

      {(images.length > 0 || pending.length > 0) && (
        <div className="flex flex-wrap gap-3 mt-3">
          {images.map((url, i) => (
            <div key={url + i} className="relative group">
              <img src={url} alt={`Profile ${i + 1}`} className="w-24 h-24 object-cover rounded-md border" />
              {i === 0 && (
                <span className="absolute bottom-0 left-0 right-0 bg-maroon/80 text-white text-[10px] text-center rounded-b-md">
                  Main
                </span>
              )}
              <button
                type="button"
                onClick={() => remove(i)}
                aria-label="Remove image"
                className="absolute -top-2 -right-2 bg-white border rounded-full w-5 h-5 flex items-center justify-center text-red-500 text-xs shadow"
              >
                <FaTimes />
              </button>
              <div className="absolute inset-x-0 -bottom-6 flex justify-center gap-1 opacity-0 group-hover:opacity-100 transition">
                {i !== 0 && (
                  <button type="button" onClick={() => setPrimary(i)} aria-label="Set as primary photo" className="bg-white border rounded p-1 text-gold text-xs shadow">
                    <FaStar />
                  </button>
                )}
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move left" className="bg-white border rounded p-1 text-gray-600 text-xs shadow disabled:opacity-30">
                  <FaArrowUp className="rotate-[-90deg]" />
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === images.length - 1} aria-label="Move right" className="bg-white border rounded p-1 text-gray-600 text-xs shadow disabled:opacity-30">
                  <FaArrowDown className="rotate-[-90deg]" />
                </button>
              </div>
            </div>
          ))}

          {pending.map((entry) => (
            <div key={entry.id} className="relative w-24 h-24 rounded-md border flex flex-col items-center justify-center text-center bg-gray-50 text-xs p-1">
              {entry.status === "uploading" ? (
                <span className="text-blue-500">Uploading…</span>
              ) : (
                <>
                  <span className="text-red-500 mb-1">{entry.error}</span>
                  <div className="flex gap-1">
                    <button type="button" onClick={() => retry(entry)} aria-label="Retry upload" className="bg-white border rounded p-1 text-maroon">
                      <FaRedo />
                    </button>
                    <button type="button" onClick={() => dismiss(entry.id)} aria-label="Dismiss" className="bg-white border rounded p-1 text-gray-500">
                      <FaTimes />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProfileImagesField;
