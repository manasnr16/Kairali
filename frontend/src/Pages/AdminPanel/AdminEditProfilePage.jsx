import React, { useState } from "react";
import { useNavigate, useParams, Link } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Swal from "sweetalert2";
import adminAxios from "../../Axios Instance/adminAxios";
import useImageUpload from "../../Utils/useImageUpload";
import ProfileFormLayout from "../../Components/ProfileForm/ProfileFormLayout";
import { biodataToFormValues } from "../../Components/ProfileForm/useProfileForm";
import Loader2 from "../../Components/Loader2";

const AdminEditProfilePage = () => {
  const { id } = useParams();
  const { uploadImage, uploading } = useImageUpload(adminAxios, "/admin/uploads");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [submitting, setSubmitting] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-profile", id],
    queryFn: async () => (await adminAxios.get(`/admin/profiles/${id}`)).data,
  });

  const save = async (values, action, force = false) => {
    const res = await adminAxios.patch(`/admin/profiles/${id}`, { ...values, action, force });
    queryClient.invalidateQueries({ queryKey: ["admin-profiles"] });
    queryClient.invalidateQueries({ queryKey: ["admin-profile", id] });
    queryClient.invalidateQueries({ queryKey: ["biodatas"] });
    return res;
  };

  const onSave = async ({ values, action }) => {
    setSubmitting(true);
    try {
      await save(values, action);
      await Swal.fire({
        icon: "success",
        title: action === "draft" ? "Draft updated" : "Profile published",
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
            await save(values, action, true);
            await Swal.fire({ icon: "success", title: "Saved", confirmButtonColor: "#7A1F2B" });
            navigate("/admin/dashboard/profiles");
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

  if (isLoading) return <Loader2 />;
  if (isError || !data) {
    return (
      <div className="text-center text-red-500 p-10">
        Could not load this profile. <Link to="/admin/dashboard/profiles" className="underline">Back to profiles</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl">
      <h1 className="text-2xl md:text-3xl font-bold text-ink mb-2">
        Edit Profile {data.status === "draft" && <span className="text-sm font-normal text-gold">(Draft)</span>}
      </h1>
      <p className="text-gray-500 text-sm mb-6">Bio ID #{data.bioId} — changes take effect once you save.</p>
      <ProfileFormLayout
        mode="admin-edit"
        initialValues={biodataToFormValues(data)}
        uploadImage={uploadImage}
        uploading={uploading}
        submitting={submitting}
        onSave={onSave}
      />
    </div>
  );
};

export default AdminEditProfilePage;
