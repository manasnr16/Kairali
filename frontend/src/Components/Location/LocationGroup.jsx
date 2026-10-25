import { useFormContext } from "react-hook-form";
import CountrySelect from "./CountrySelect";
import RegionSelect from "./RegionSelect";
import DistrictSelect from "./DistrictSelect";
import CitySelect from "./CitySelect";

// Composes the full country -> state -> district -> city cascade for one
// location (native OR current residence). `prefix` is "native" or "current"
// so both groups can render side by side without colliding field names.
const LocationGroup = ({ prefix, title, countryRequired = true }) => {
  const { watch } = useFormContext();
  const country = watch(`${prefix}Country`);
  const state = watch(`${prefix}State`);

  return (
    <fieldset className="md:col-span-2 border border-gray-200 rounded-lg p-4">
      <legend className="px-2 -ml-2 font-semibold text-ink">{title}</legend>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <CountrySelect name={`${prefix}Country`} label="Country" required={countryRequired} />
        <RegionSelect name={`${prefix}State`} countryName={country} />
        <DistrictSelect name={`${prefix}District`} countryName={country} stateName={state} />
        <CitySelect name={`${prefix}City`} countryName={country} stateName={state} required={false} />
      </div>
    </fieldset>
  );
};

export default LocationGroup;
