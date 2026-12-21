import React, { useState } from "react";
import { FaStar } from "react-icons/fa";
import StoryPhoto from "../../../Components/StoryPhoto";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import axiosInstance from "../../../Axios Instance/axios";
import Loader from "../../../Components/Loader";

const TABS = [
  { status: "pending", label: "Waiting for review", empty: "No stories are waiting for review." },
  { status: "approved", label: "Published", empty: "No stories are published." },
  { status: "rejected", label: "Rejected", empty: "No stories have been rejected." },
];

const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Not given" : date.toDateString();
};
const person = (name, bioId) => `${name || "Unknown profile"} (ID ${bioId ?? "—"})`;

const SuccessStories = () => {
  const [status, setStatus] = useState("pending");
  const [openId, setOpenId] = useState(null);
  const [saving, setSaving] = useState(false);
  const queryClient = useQueryClient();

  const { data: stories = [], isLoading, isError } = useQuery({
    queryKey: ["manageSuccessStories", status],
    queryFn: async () => (await axiosInstance.get("/manage-success-stories", { params: { status } })).data,
  });
  const selected = stories.find((story) => story._id === openId);

  const review = async (id, next) => {
    setSaving(true);
    try {
      await axiosInstance.patch(`/success-story/${id}/status`, { status: next });
      toast.success(next === "approved" ? "The story is now public." : "The story is hidden from the website.");
      setOpenId(null);
      queryClient.invalidateQueries({ queryKey: ["manageSuccessStories"] });
      queryClient.invalidateQueries({ queryKey: ["successStories"] });
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not update this story. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="px-2 lg:px-8 py-6">
      <h1 className="text-2xl md:text-3xl font-bold mb-2 text-center md:text-left">Success Stories</h1>
      <p className="text-sm text-gray-500 mb-6 text-center md:text-left">
        New stories are public only after you approve them.
      </p>

      <div className="flex flex-wrap gap-2 mb-6">
        {TABS.map((tab) => (
          <button
            key={tab.status}
            type="button"
            aria-pressed={status === tab.status}
            onClick={() => setStatus(tab.status)}
            className={`px-4 py-2 rounded text-sm border border-maroon ${
              status === tab.status ? "bg-maroon text-white" : "text-maroon hover:bg-maroon/10"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <Loader />
      ) : isError ? (
        <p className="text-red-500 text-center">Could not load the stories.</p>
      ) : stories.length === 0 ? (
        <p className="text-gray-500 mt-10 text-center">{TABS.find((tab) => tab.status === status).empty}</p>
      ) : (
        <ul className="space-y-4">
          {stories.map((story) => (
            <li key={story._id} className="bg-white shadow rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 text-sm">
                <p className="font-semibold text-ink break-words">{story.title}</p>
                <p className="text-gray-600">
                  {person(story.selfName, story.selfId)} and {person(story.partnerName, story.partnerId)}
                </p>
                <p className="text-gray-500">Married {formatDate(story.marriageDate)}</p>
              </div>
              <button type="button" onClick={() => setOpenId(story._id)} className="bg-maroon hover:bg-maroon-dark text-white px-3 py-2 rounded text-sm">
                View Story
              </button>
            </li>
          ))}
        </ul>
      )}

      {selected && (
        <div role="dialog" aria-modal="true" aria-label={selected.title} className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-lg w-11/12 sm:w-full max-w-xl mx-auto shadow-xl relative overflow-y-auto max-h-[90vh]">
            <button type="button" onClick={() => setOpenId(null)} aria-label="Close" className="absolute top-2 right-3 text-red-600 text-3xl font-bold">
              &times;
            </button>
            <StoryPhoto story={selected} className="w-full h-72 rounded-t-lg" />

            <div className="p-4 sm:p-6">
              <h2 className="text-xl sm:text-2xl font-bold text-ink mb-2 break-words">{selected.title}</h2>
              <p className="text-sm text-gray-600 mb-1">
                <span className="font-semibold">Sent by:</span> {person(selected.selfName, selected.selfId)}
              </p>
              <p className="text-sm text-gray-600 mb-1">
                <span className="font-semibold">Partner:</span> {person(selected.partnerName, selected.partnerId)}
              </p>
              <p className="text-sm text-gray-600 mb-2">
                <span className="font-semibold">Marriage Date:</span> {formatDate(selected.marriageDate)}
              </p>
              <div className="flex items-center mb-3">
                {Array.from({ length: selected.rating || 0 }).map((_, i) => (
                  <FaStar key={i} className="text-gold mr-1" />
                ))}
              </div>
              <p className="text-gray-700 text-sm sm:text-base whitespace-pre-wrap break-words">{selected.story}</p>

              {status === "pending" && (
                <p className="text-sm text-gray-600 mt-4">
                  Before approving, check that the partner also agrees to their story and photo being public.
                </p>
              )}
              <div className="flex flex-wrap gap-3 mt-4">
                {status !== "approved" && (
                  <button type="button" disabled={saving} onClick={() => review(selected._id, "approved")} className="bg-forest text-white px-4 py-2 rounded text-sm disabled:opacity-60">
                    Approve and publish
                  </button>
                )}
                {status !== "rejected" && (
                  <button type="button" disabled={saving} onClick={() => review(selected._id, "rejected")} className="border border-red-600 text-red-600 px-4 py-2 rounded text-sm disabled:opacity-60">
                    {status === "approved" ? "Remove from website" : "Reject"}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SuccessStories;
