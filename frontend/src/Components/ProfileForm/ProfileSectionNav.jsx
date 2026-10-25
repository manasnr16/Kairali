import { SECTIONS } from "./useProfileForm";

// Tabs that preserve all entered data (the fields themselves stay registered
// in the shared react-hook-form instance regardless of which tab is shown),
// scroll horizontally instead of overflowing on mobile, and show a dot for
// any section that still has a publish-blocking field missing.
const ProfileSectionNav = ({ active, onChange, errorsBySection }) => (
  <div className="flex gap-1 overflow-x-auto border-b border-gray-200 mb-6 -mx-1 px-1">
    {SECTIONS.map((s) => {
      const hasErrors = (errorsBySection[s.key] || []).length > 0;
      const isActive = active === s.key;
      return (
        <button
          key={s.key}
          type="button"
          onClick={() => onChange(s.key)}
          className={`relative whitespace-nowrap px-4 py-3 text-sm font-medium border-b-2 transition ${
            isActive ? "border-maroon text-maroon" : "border-transparent text-gray-500 hover:text-ink"
          }`}
        >
          {s.label}
          {hasErrors && (
            <span
              className="absolute top-2 right-1 w-2 h-2 rounded-full bg-red-500"
              aria-label="Incomplete section"
            />
          )}
        </button>
      );
    })}
  </div>
);

export default ProfileSectionNav;
