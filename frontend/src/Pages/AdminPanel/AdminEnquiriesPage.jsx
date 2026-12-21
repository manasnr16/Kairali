import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import adminAxios from "../../Axios Instance/adminAxios";

// Messages sent through the public "Get in Touch" form.
const AdminEnquiriesPage = () => {
  const [status, setStatus] = useState("new");
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-enquiries", status, page],
    queryFn: async () => (await adminAxios.get("/admin/enquiries", { params: { status, page } })).data,
  });
  const { enquiries = [], total = 0, totalPages = 1 } = data || {};

  const updateStatus = async (id, next) => {
    try {
      await adminAxios.patch(`/admin/enquiries/${id}/status`, { status: next });
      queryClient.invalidateQueries({ queryKey: ["admin-enquiries"] });
    } catch {
      toast.error("Could not update this enquiry. Please try again.");
    }
  };

  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-ink">
          Enquiries <span className="text-base font-normal text-gray-500">({total})</span>
        </h1>
        <select
          aria-label="Filter enquiries"
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="border border-gray-300 rounded px-3 py-2 bg-white"
        >
          <option value="new">New</option>
          <option value="handled">Handled</option>
          <option value="">All</option>
        </select>
      </div>

      {isLoading ? (
        <p className="text-gray-500">Loading…</p>
      ) : isError ? (
        <p className="text-red-500">Could not load the enquiries.</p>
      ) : enquiries.length === 0 ? (
        <p className="text-gray-500">No enquiries here.</p>
      ) : (
        <ul className="space-y-4">
          {enquiries.map((enquiry) => (
            <li key={enquiry._id} className="bg-white rounded-xl shadow-sm p-5">
              <div className="flex flex-wrap justify-between gap-2 mb-2">
                <p className="min-w-0 break-words">
                  <span className="font-semibold text-ink">{enquiry.name}</span>{" "}
                  <a href={`mailto:${enquiry.email}`} className="text-maroon hover:underline break-all">{enquiry.email}</a>
                </p>
                <time dateTime={enquiry.createdAt} className="text-sm text-gray-500">
                  {new Date(enquiry.createdAt).toLocaleString()}
                </time>
              </div>
              <p className="text-gray-700 whitespace-pre-wrap break-words mb-3">{enquiry.message}</p>
              <button
                type="button"
                onClick={() => updateStatus(enquiry._id, enquiry.status === "new" ? "handled" : "new")}
                className="text-sm px-3 py-1.5 rounded border border-maroon text-maroon hover:bg-maroon/10"
              >
                {enquiry.status === "new" ? "Mark as handled" : "Reopen"}
              </button>
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 && (
        <div className="mt-6 flex justify-center items-center gap-3">
          <button type="button" onClick={() => setPage((p) => p - 1)} disabled={page <= 1} className="px-3 py-1 bg-gray-200 rounded disabled:opacity-50">Prev</button>
          <span>Page {page} of {totalPages}</span>
          <button type="button" onClick={() => setPage((p) => p + 1)} disabled={page >= totalPages} className="px-3 py-1 bg-gray-200 rounded disabled:opacity-50">Next</button>
        </div>
      )}
    </div>
  );
};

export default AdminEnquiriesPage;
