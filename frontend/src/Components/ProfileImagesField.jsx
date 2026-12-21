import { useRef, useState } from "react";
import { toast } from "react-toastify";
import { FaTimes, FaArrowUp, FaArrowDown, FaStar, FaRedo, FaCloudUploadAlt } from "react-icons/fa";
import { IMAGE_RULES } from "../data/biodataOptions";

let nextTempId = 0;

// Identifies "the same file picked twice"; every upload gets its own URL, so
// the URLs alone cannot reveal a duplicate.
const fileKey = (file) => `${file.name}|${file.size}|${file.lastModified}`;

// Controlled multi-image picker. `images` is an array of hosted URLs and the
// first one is used as the profile's main photo. Supports drag-and-drop,
// reordering, a primary-photo picker, and retrying a failed upload — all
// still going through the given `uploadImage` helper, no new
// storage dependency.
//
// `onChange` always receives an updater `(currentImages) => nextImages`, never
// a finished array: several uploads finish in any order, and each must build on
// whatever is in the form at that moment rather than on the list it started with.
const ProfileImagesField = ({ images = [], onChange, uploadImage, minImages = IMAGE_RULES.min }) => {
  const { max, maxSizeMB, accept } = IMAGE_RULES;
  const [pending, setPending] = useState([]); // [{ id, file, status: "uploading"|"error", error }]
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);
  const uploadedKeys = useRef(new Map()); // url -> fileKey

  const roomLeft = max - images.length - pending.length;

  const uploadOne = async (entry) => {
    try {
      const url = await uploadImage(entry.file);
      if (!url) throw new Error("Upload failed");
      uploadedKeys.current.set(url, fileKey(entry.file));
      onChange((current) => (current.includes(url) || current.length >= max ? current : [...current, url]));
      setPending((prev) => prev.filter((p) => p.id !== entry.id));
    } catch (error) {
      setPending((prev) =>
        prev.map((p) => (p.id === entry.id ? { ...p, status: "error", error: error.message || "Upload failed" } : p))
      );
    }
  };

  const addFiles = (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    const room = roomLeft;
    if (room <= 0) {
      toast.error(`You can upload at most ${max} images.`);
      return;
    }

    const valid = [];
    const known = new Set([
      ...pending.map((p) => fileKey(p.file)),
      ...images.map((url) => uploadedKeys.current.get(url)),
    ]);
    for (const file of files) {
      if (!accept.includes(file.type)) {
        toast.error(`${file.name}: only JPG, PNG or WEBP images are allowed.`);
      } else if (file.size > maxSizeMB * 1024 * 1024) {
        toast.error(`${file.name}: larger than ${maxSizeMB} MB.`);
      } else if (file.size === 0) {
        toast.error(`${file.name}: this file is empty.`);
      } else if (known.has(fileKey(file))) {
        toast.info(`${file.name} has already been added.`);
      } else {
        known.add(fileKey(file));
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
  const remove = (url) => onChange((current) => current.filter((u) => u !== url));
  const setPrimary = (url) => onChange((current) => [url, ...current.filter((u) => u !== url)]);
  const move = (url, dir) =>
    onChange((current) => {
      const index = current.indexOf(url);
      const target = index + dir;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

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
        onKeyDown={(e) => {
          if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        role="button"
        tabIndex={roomLeft <= 0 ? -1 : 0}
        aria-disabled={roomLeft <= 0}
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
          aria-label="Choose profile photos"
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }}
          disabled={roomLeft <= 0}
          className="hidden"
        />
      </div>

      {(images.length > 0 || pending.length > 0) && (
        <div className="flex flex-wrap gap-x-3 gap-y-9 mt-3 pb-7">
          {images.map((url, i) => (
            <div key={url} className="relative group">
              <img src={url} alt={`Profile ${i + 1}`} className="w-24 h-24 object-cover rounded-md border" />
              {i === 0 && (
                <span className="absolute bottom-0 left-0 right-0 bg-maroon/80 text-white text-[10px] text-center rounded-b-md">
                  Main
                </span>
              )}
              <button
                type="button"
                onClick={() => remove(url)}
                aria-label={`Remove photo ${i + 1}`}
                className="absolute -top-2 -right-2 bg-white border rounded-full w-5 h-5 flex items-center justify-center text-red-500 text-xs shadow"
              >
                <FaTimes />
              </button>
              <div className="absolute inset-x-0 -bottom-6 flex justify-center gap-1 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 transition">
                {i !== 0 && (
                  <button type="button" onClick={() => setPrimary(url)} aria-label="Set as primary photo" className="bg-white border rounded p-1 text-gold text-xs shadow">
                    <FaStar />
                  </button>
                )}
                <button type="button" onClick={() => move(url, -1)} disabled={i === 0} aria-label="Move left" className="bg-white border rounded p-1 text-gray-600 text-xs shadow disabled:opacity-30">
                  <FaArrowUp className="rotate-[-90deg]" />
                </button>
                <button type="button" onClick={() => move(url, 1)} disabled={i === images.length - 1} aria-label="Move right" className="bg-white border rounded p-1 text-gray-600 text-xs shadow disabled:opacity-30">
                  <FaArrowDown className="rotate-[-90deg]" />
                </button>
              </div>
            </div>
          ))}

          {pending.map((entry) => (
            <div key={entry.id} className="relative w-24 h-24 rounded-md border flex flex-col items-center justify-center text-center bg-gray-50 text-xs p-1">
              {entry.status === "uploading" ? (
                <span role="status" className="text-blue-600 flex flex-col items-center gap-1">
                  <span aria-hidden="true" className="w-5 h-5 rounded-full border-2 border-blue-200 border-t-blue-600 animate-spin" />
                  Uploading…
                </span>
              ) : (
                <>
                  <span role="alert" className="text-red-600 mb-1 leading-tight line-clamp-3">{entry.error}</span>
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
