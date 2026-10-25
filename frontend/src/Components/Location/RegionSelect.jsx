import { useMemo } from "react";
import { useFormContext } from "react-hook-form";
import { getStates, regionLabel } from "../../data/locationService";
import { fieldClass } from "../ProfileForm/fieldClass";

// State / Province / Emirate — the label adapts to the selected country
// (see regionLabel in locationService) since not every country calls its
// first-level division "State".
const RegionSelect = ({ name, countryName }) => {
  const { register, setValue } = useFormContext();
  const states = useMemo(() => getStates(countryName), [countryName]);
  const label = regionLabel(countryName);

  if (!countryName) {
    return (
      <div>
        <label className="block mb-2 font-medium text-gray-700">{label}</label>
        <select disabled className={fieldClass(false, "bg-gray-100 cursor-not-allowed")}>
          <option>Select a country first</option>
        </select>
      </div>
    );
  }

  return (
    <div>
      <label className="block mb-2 font-medium text-gray-700">{label}</label>
      {states.length ? (
        <select
          {...register(name, {
            onChange: () => {
              const prefix = name.replace(/State$/, "");
              setValue(`${prefix}District`, "");
              setValue(`${prefix}City`, "");
            },
          })}
          className={fieldClass(false)}
        >
          <option value="">{`Select ${label.toLowerCase()}`}</option>
          {states.map((s) => (
            <option key={s.isoCode} value={s.name}>{s.name}</option>
          ))}
        </select>
      ) : (
        <input
          {...register(name)}
          className={fieldClass(false)}
          placeholder={`${label} (enter manually)`}
        />
      )}
    </div>
  );
};

export default RegionSelect;
