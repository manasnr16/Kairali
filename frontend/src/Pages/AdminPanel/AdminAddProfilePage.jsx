import React, { useState } from "react";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import Swal from "sweetalert2";
import adminAxios from "../../Axios Instance/adminAxios";
import useImageUpload from "../../Utils/useImageUpload";
import ProfileFormLayout from "../../Components/ProfileForm/ProfileFormLayout";

const AdminAddProfilePage = () => {
  const { uploadImage, uploading } = useImageUpload(adminAxios, "/admin/uploads");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);

  const createProfile = async (values, action, force = false) => {
    const res = await adminAxios.post("/admin/profiles", { ...values, action, force });
    queryClient.invalidateQueries({ queryKey: ["admin-profiles"] });
    queryClient.invalidateQueries({ queryKey: ["biodatas"] });
    return res;
  };

  const onSave = async ({ values, action }) => {
    setSubmitting(true);
    try {
      const res = await createProfile(values, action);
      await Swal.fire({
        icon: "success",
        title: action === "draft" ? "Draft saved" : "Profile published",
        text:
          action === "draft"
            ? `Biodata ID ${res.data?.data?.bioId} was saved as a draft. It is not visible on the website yet.`
            : `Biodata ID ${res.data?.data?.bioId} is now live on the website.`,
        confirmButtonColor: "#7A1F2B",
      });
      navigate("/admin/dashboard/profiles");
    } catch (error) {
      if (error.response?.status === 409 && error.response.data?.duplicateMobileWarning) {
        const confirm = await Swal.fire({
          icon: "warning",
          title: "Mobile number already in use",
          text: `${error.response.data.message} Save anyway?`,
          showCancelButton: true,
          confirmButtonText: "Save anyway",
          confirmButtonColor: "#7A1F2B",
        });
        if (confirm.isConfirmed) {
          try {
            await createProfile(values, action, true);
            await Swal.fire({
              icon: "success",
              title: action === "draft" ? "Draft saved" : "Profile published",
              confirmButtonColor: "#7A1F2B",
            });
            navigate("/admin/dashboard/profiles");
            return;
          } catch (err2) {
            Swal.fire({ icon: "error", title: "Could not save profile", text: err2.response?.data?.message || err2.message });
          }
        }
        return;
      }
      Swal.fire({
        icon: "error",
        title: "Could not save profile",
        text: error.response?.data?.message || error.message || "Something went wrong",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl">
      <h1 className="text-2xl md:text-3xl font-bold text-ink mb-2">Add Profile</h1>
      <p className="text-gray-500 text-sm mb-6">
        Fill in as much as you have — save a draft anytime and come back later, or publish once it's ready to go live.
      </p>
      <ProfileFormLayout
        mode="admin-create"
        uploadImage={uploadImage}
        uploading={uploading}
        submitting={submitting}
        onSave={onSave}
      />
    </div>
  );
};

export default AdminAddProfilePage;
