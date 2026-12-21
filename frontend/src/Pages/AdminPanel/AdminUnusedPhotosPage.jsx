import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import adminAxios from "../../Axios Instance/adminAxios";

// Stored photos that no profile or success story uses any more. The image host
// only deletes a photo through its private link, so a person has to open it.
const AdminUnusedPhotosPage = () => {
  const [checking, setChecking] = useState(null);
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-unused-images"],
    queryFn: async () => (await adminAxios.get("/admin/unused-images")).data,
  });
  const { images = [], total = 0 } = data || {};

  const confirmDeleted = async (image) => {
    setChecking(image._id);
    try {
      const res = await adminAxios.patch(`/admin/unused-images/${image._id}/deleted`);
      toast.success(res.data.verified ? "The photo is gone from the image host." : "Marked as deleted.");
      await queryClient.invalidateQueries({ queryKey: ["admin-unused-images"] });
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not check this photo. Please try again.");
    } finally {
      setChecking(null);
    }
  };

  return (
    <div className="max-w-5xl">
      <h1 className="text-2xl md:text-3xl font-bold text-ink mb-2">
        Unused Photos <span className="text-base font-normal text-gray-500">({total})</span>
      </h1>
      <p className="text-gray-500 text-sm mb-6">
        These photos were removed from a profile or never saved, but are still stored on the image host. Open the
        delete link, confirm there, then click “Check it is deleted”.
      </p>

      {isLoading ? (
        <p className="text-gray-500">Loading…</p>
      ) : isError ? (
        <p className="text-red-500">Could not load the photos.</p>
      ) : images.length === 0 ? (
        <p className="text-gray-500">No unused photos.</p>
      ) : (
        <ul className="space-y-4">
          {images.map((image) => (
            <li key={image._id} className="bg-white rounded-xl shadow-sm p-4 flex flex-wrap items-center gap-4">
              <img src={image.url} alt="" className="w-20 h-20 object-cover rounded-md border" />
              <div className="flex-1 min-w-48 text-sm">
                <p className="break-all"><span className="font-semibold">Owner:</span> {image.owner}</p>
                <p className="text-gray-500">{new Date(image.createdAt).toLocaleString()}</p>
                {!image.deleteUrl && (
                  <p className="text-gray-600 mt-1">
                    No delete link was saved for this photo. Delete it from the ImgBB account:{" "}
                    <a href={image.url} target="_blank" rel="noopener noreferrer" className="text-maroon underline break-all">{image.url}</a>
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {image.deleteUrl && (
                  <a href={image.deleteUrl} target="_blank" rel="noopener noreferrer" className="text-sm px-3 py-1.5 rounded bg-maroon hover:bg-maroon-dark text-white">
                    Open delete link
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => confirmDeleted(image)}
                  disabled={checking === image._id}
                  className="text-sm px-3 py-1.5 rounded border border-maroon text-maroon hover:bg-maroon/10 disabled:opacity-60"
                >
                  {checking === image._id ? "Checking…" : "Check it is deleted"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default AdminUnusedPhotosPage;
