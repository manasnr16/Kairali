import { useMemo } from "react";
import { useFormContext } from "react-hook-form";
import { getDistricts, hasFixedDistricts } from "../../data/locationService";
import { fieldClass } from "../ProfileForm/fieldClass";

// Kerala is the one place with a known, fixed district list; everywhere else
// district is optional free text, since most countries in the dataset don't
// have reliable district-level data.
const DistrictSelect = ({ name, countryName, stateName }) => {
  const { register, formState: { errors } } = useFormContext();
  const districts = useMemo(() => getDistricts(countryName, stateName), [countryName, stateName]);
  const error = name.split(".").reduce((e, k) => e?.[k], errors);
  const fixed = hasFixedDistricts(countryName, stateName);

  return (
    <div>
      <label className="block mb-2 font-medium text-gray-700">District</label>
      {fixed ? (
        <select {...register(name)} className={fieldClass(error)}>
          <option value="">Select district</option>
          {districts.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      ) : (
        <input
          {...register(name)}
          className={fieldClass(error)}
          placeholder="District / locality (optional)"
        />
      )}
    </div>
  );
};

export default DistrictSelect;
