import { FaExclamationTriangle } from "react-icons/fa";
import { SECTIONS } from "./useProfileForm";

// Shown when "Publish Profile" is blocked — lists exactly what's missing,
// grouped by section, each jumping straight to the relevant tab and field.
const FormValidationSummary = ({ errors, onJump }) => {
  if (!errors.length) return null;

  return (
    <div role="alert" className="border border-red-300 bg-red-50 rounded-lg p-4 mb-6">
      <p className="flex items-center gap-2 font-semibold text-red-700 mb-2">
        <FaExclamationTriangle /> Fix the following before publishing:
      </p>
      <ul className="space-y-1 text-sm">
        {errors.map((e) => (
          <li key={e.field}>
            <button
              type="button"
              onClick={() => onJump(e)}
              className="text-red-700 underline hover:text-red-900 text-left"
            >
              {SECTIONS.find((s) => s.key === e.section)?.label || e.section}: {e.message}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default FormValidationSummary;
