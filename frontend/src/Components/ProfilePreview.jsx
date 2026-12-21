import { FaHeart, FaEnvelope, FaPhone } from "react-icons/fa";

// The single presentational view of a biodata, reused by the public
// BiodataDetails page (real API data, isPreview=false) and the admin's
// in-form "Preview Profile" action (live, unsaved form values, isPreview=true).
// Keeping one component means the preview can never visually drift from what
// the public site actually renders.
const ProfilePreview = ({ biodata, isPreview = false, showActions = true, onFavourite, onRequestContact, children }) => {
  if (!biodata) return null;

  const images = biodata.images?.length ? biodata.images : biodata.profileImage ? [biodata.profileImage] : [];
  const optionalRow = (label, value) =>
    value ? <p key={label}><strong>{label}:</strong> {value}</p> : null;

  return (
    <div className={`min-h-screen bg-cream pb-20 overflow-hidden ${isPreview ? "pt-12" : "pt-24"}`}>
      {isPreview && (
        <div className="max-w-7xl mx-auto px-4 mb-2">
          <div className="bg-gold/20 text-maroon-dark text-sm font-medium px-4 py-2 rounded-lg text-center">
            Preview only — this is how the public profile will look. Nothing has been published yet.
          </div>
        </div>
      )}
      <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-6 p-4 md:h-[100vh]">
        <div className="min-w-0 h-auto md:h-[100vh] md:sticky md:top-0 mt-2 md:mt-0 overflow-hidden rounded-xl">
          {images[0] ? (
            <img src={images[0]} alt="Profile" className="w-full h-auto md:h-full object-cover rounded-xl" />
          ) : (
            <div className="w-full h-64 md:h-full flex items-center justify-center bg-sand/40 rounded-xl text-gray-400">
              No photo yet
            </div>
          )}
        </div>

        <div className="min-w-0 overflow-visible pt-6 pb-16 px-1 md:overflow-y-auto md:h-[100vh] md:pt-6 md:pr-3 hide-scrollbar">
          <h1 className="text-3xl subtitle-font font-bold text-[#2B211C] uppercase break-words">{biodata.name || "Untitled profile"}</h1>

          <div className="flex flex-wrap gap-3 mt-4">
            {biodata.presentDivision && (
              <div className="bg-sand text-ink px-3 py-1 rounded-full text-sm">Location: {biodata.presentDivision}</div>
            )}
            {biodata.age != null && biodata.age !== "" && (
              <div className="bg-gold/20 text-maroon-dark px-3 py-1 rounded-full text-sm">Age: {biodata.age}</div>
            )}
            {biodata.height && (
              <div className="bg-forest/10 text-forest px-3 py-1 rounded-full text-sm">Height: {biodata.height}</div>
            )}
            {biodata.occupation && (
              <div className="bg-maroon/10 text-maroon px-3 py-1 rounded-full text-sm">Profession: {biodata.occupation}</div>
            )}
          </div>

          {images.length > 0 && (
            <div className="mt-6">
              <h3 className="font-semibold text-lg mb-2 text-gray-700">Photo Gallery</h3>
              <div className="flex flex-wrap gap-3">
                {images.map((src, i) => (
                  <img key={src + i} src={src} className="w-20 h-20 rounded-md object-cover" alt={`Gallery ${i + 1}`} />
                ))}
              </div>
            </div>
          )}

          <div className="mt-6">
            <h3 className="font-semibold text-lg mb-2 text-gray-700">Contact Info</h3>
            {/* The server only sends mobile/email to viewers who may see them. */}
            {biodata.contactVisible && !isPreview ? (
              <div>
                <p className="flex items-center gap-2 text-forest"><FaPhone /> {biodata.mobile || "Not provided"}</p>
                <p className="flex items-center gap-2 text-forest break-all"><FaEnvelope className="shrink-0" /> {biodata.email}</p>
              </div>
            ) : (
              <p className="text-red-500">Contact info is available to premium members and on approved requests.</p>
            )}
          </div>

          <h3 className="font-semibold text-lg my-4 text-gray-700">Personal Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-ink">
            {optionalRow("Father's Name", biodata.fatherName)}
            {optionalRow("Mother's Name", biodata.motherName)}
            {biodata.weight && optionalRow("Weight", `${biodata.weight} kg`)}
            {optionalRow("Marital Status", biodata.maritalStatus)}
            {optionalRow("Mother Tongue", biodata.motherTongue)}
            {optionalRow("Religion", biodata.religion)}
            {optionalRow("Community", biodata.community)}
            {optionalRow("Complexion", biodata.race)}
            {optionalRow("Permanent Location", biodata.permanentDivision)}
            {optionalRow("Qualification", biodata.qualification)}
            {optionalRow("Specialization", biodata.specialization)}
            {optionalRow("Employer", biodata.employer)}
            {optionalRow("Native Location", [biodata.nativeCity, biodata.nativeState, biodata.nativeCountry].filter(Boolean).join(", "))}
            {optionalRow("Current Residence", [biodata.currentCity, biodata.currentState, biodata.currentCountry].filter(Boolean).join(", "))}
            {optionalRow("Residence Status", biodata.residenceClassification)}
            {(biodata.preferredAgeMin || biodata.preferredAgeMax) &&
              optionalRow("Preferred Age", `${biodata.preferredAgeMin || "?"} - ${biodata.preferredAgeMax || "?"}`)}
            <p><strong>Bio ID:</strong> #{biodata.bioId ?? "—"}</p>
          </div>

          {showActions && (
            <div className="mt-8 flex flex-col sm:flex-row gap-4">
              <button
                onClick={() => onFavourite?.(biodata)}
                className="bg-maroon hover:bg-maroon-dark text-white px-6 py-2 rounded-lg flex items-center justify-center gap-2"
              >
                <FaHeart /> Add to Favourites
              </button>
              {!biodata.contactVisible && (
                <button onClick={() => onRequestContact?.(biodata)} className="bg-maroon hover:bg-maroon-dark w-full text-white px-6 py-2 rounded-lg">
                  Request Contact Info
                </button>
              )}
            </div>
          )}

          {children}
        </div>
      </div>
    </div>
  );
};

export default ProfilePreview;
