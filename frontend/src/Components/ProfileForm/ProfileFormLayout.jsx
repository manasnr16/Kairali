import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import ProfileSectionNav from "./ProfileSectionNav";
import FormValidationSummary from "./FormValidationSummary";
import PersonalDetailsSection from "./PersonalDetailsSection";
import EducationCareerSection from "./EducationCareerSection";
import LocationPreferencesSection from "./LocationPreferencesSection";
import PhotosPublishingSection from "./PhotosPublishingSection";
import ProfilePreview from "../ProfilePreview";
import { DEFAULT_VALUES, SECTIONS, getPublishErrors } from "./useProfileForm";

const SECTION_COMPONENTS = {
  personal: PersonalDetailsSection,
  education: EducationCareerSection,
  location: LocationPreferencesSection,
  photos: PhotosPublishingSection,
};

// Shared by AdminAddProfilePage ("admin-create"), AdminEditProfilePage
// ("admin-edit") and the member's own EditBiodata ("member"). Owns the
// react-hook-form instance, the tab state (switching tabs never loses data —
// react-hook-form keeps every field's value even while its section isn't
// mounted), and the Draft/Preview/Publish (admin) or Save (member) actions.
// Actual persistence is left to the caller via `onSave`.
const ProfileFormLayout = ({ mode, initialValues, uploadImage, uploading, submitting, onSave }) => {
  const methods = useForm({ defaultValues: { ...DEFAULT_VALUES, ...initialValues } });
  const { handleSubmit, getValues, trigger, setFocus, formState } = methods;
  const [active, setActive] = useState("personal");
  const [publishErrors, setPublishErrors] = useState([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const isAdmin = mode === "admin-create" || mode === "admin-edit";

  const errorsBySection = SECTIONS.reduce((acc, s) => {
    acc[s.key] = publishErrors.filter((e) => e.section === s.key);
    return acc;
  }, {});

  const jumpTo = (err) => {
    setActive(err.section);
    setTimeout(() => setFocus(err.field), 0);
  };

  // Full "ready to publish" check: the always-required fields (biodataType,
  // name, mobile, email) via react-hook-form's own validation, plus every
  // publish-only requirement from getPublishErrors (mirrors the backend).
  const runFullCheck = async () => {
    const basicOk = await trigger();
    const errs = getPublishErrors(getValues());
    setPublishErrors(errs);

    if (!basicOk) {
      const firstInvalid = Object.keys(formState.errors)[0];
      if (firstInvalid) setFocus(firstInvalid);
      return false;
    }
    if (errs.length) {
      jumpTo(errs[0]);
      return false;
    }
    return true;
  };

  const handleDraft = handleSubmit(async (values) => {
    setPublishErrors([]);
    await onSave({ values, action: "draft" });
  });

  const handlePublish = async () => {
    if (!(await runFullCheck())) return;
    await onSave({ values: getValues(), action: "publish" });
  };

  const handleMemberSave = async () => {
    if (!(await runFullCheck())) return;
    await onSave({ values: getValues(), action: "save" });
  };

  const ActiveSection = SECTION_COMPONENTS[active];

  return (
    <FormProvider {...methods}>
      <form onSubmit={(e) => e.preventDefault()} noValidate className="bg-white rounded-xl shadow-sm p-6">
        <ProfileSectionNav active={active} onChange={setActive} errorsBySection={errorsBySection} />
        <FormValidationSummary errors={publishErrors} onJump={jumpTo} />

        {active === "photos" ? (
          <ActiveSection uploadImage={uploadImage} uploading={uploading} />
        ) : (
          <ActiveSection />
        )}

        <div className="sticky bottom-0 bg-white border-t mt-6 pt-4 pb-2 flex flex-col sm:flex-row gap-3 justify-end">
          {isAdmin && (
            <button
              type="button"
              onClick={handleDraft}
              disabled={submitting || uploading}
              className="px-6 py-3 rounded-lg border border-gray-300 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
            >
              Save as Draft
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="px-6 py-3 rounded-lg border border-gold text-maroon font-semibold hover:bg-gold/10"
            >
              Preview Profile
            </button>
          )}
          <button
            type="button"
            onClick={isAdmin ? handlePublish : handleMemberSave}
            disabled={submitting || uploading}
            className="px-8 py-3 bg-gradient-to-r from-maroon to-gold text-white rounded-lg font-semibold hover:opacity-90 transition disabled:opacity-60"
          >
            {submitting ? "Saving…" : isAdmin ? "Publish Profile" : "Save Biodata"}
          </button>
        </div>
      </form>

      {previewOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 overflow-y-auto" role="dialog" aria-modal="true" aria-label="Profile preview">
          <button
            type="button"
            onClick={() => setPreviewOpen(false)}
            aria-label="Close preview"
            className="fixed top-4 right-4 z-[60] bg-white rounded-full w-10 h-10 shadow flex items-center justify-center text-xl leading-none"
          >
            ×
          </button>
          <ProfilePreview biodata={getValues()} isPreview showActions={false} />
        </div>
      )}
    </FormProvider>
  );
};

export default ProfileFormLayout;
