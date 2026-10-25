import { useMemo } from "react";
import { useFormContext } from "react-hook-form";
import { getCountries } from "../../data/locationService";
import { fieldClass } from "../ProfileForm/fieldClass";

// Country selector shared by native location, current residence, and
// employment country — one dataset, no duplicated country lists. `required`
// only adds a visual "*"; actual publish-time enforcement is centralized in
// getPublishErrors (useProfileForm.js) so a draft is never blocked by it.
const CountrySelect = ({ name, label, required = false }) => {
  const { register, setValue } = useFormContext();
  const countries = useMemo(() => getCountries(), []);

  return (
    <div>
      {label && <label className="block mb-2 font-medium text-gray-700">{label}{required && " *"}</label>}
      <select
        {...register(name, {
          onChange: () => {
            // Country changed — the state/district/city picked for the old
            // country can no longer be valid, so clear them downstream.
            const prefix = name.replace(/Country$/, "");
            setValue(`${prefix}State`, "");
            setValue(`${prefix}District`, "");
            setValue(`${prefix}City`, "");
          },
        })}
        className={fieldClass(false)}
      >
        <option value="">Select country</option>
        {countries.map((c) => (
          <option key={c.isoCode} value={c.name}>{c.name}</option>
        ))}
      </select>
    </div>
  );
};

export default CountrySelect;
