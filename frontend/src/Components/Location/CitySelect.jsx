import { useQuery } from "@tanstack/react-query";
import { useFormContext } from "react-hook-form";
import { loadCities } from "../../data/locationService";
import { fieldClass } from "../ProfileForm/fieldClass";

// A searchable "type or pick" city field via a native <datalist> — it's
// backed by the bundled dataset for the selected state, but typing any value
// not in the list is always accepted (the manual-entry fallback the brief
// requires for cities the dataset doesn't have).
const CitySelect = ({ name, countryName, stateName, required = false }) => {
  const { register } = useFormContext();
  // Only suggestions: while loading, or if loading fails, typing still works.
  const { data: cities = [] } = useQuery({
    queryKey: ["cities", countryName, stateName],
    queryFn: () => loadCities(countryName, stateName),
    enabled: !!stateName,
    staleTime: Infinity,
  });
  const listId = `${name}-cities`;

  return (
    <div>
      <label className="block mb-2 font-medium text-gray-700">City / Town{required && " *"}</label>
      <input
        {...register(name)}
        list={cities.length ? listId : undefined}
        className={fieldClass(false)}
        placeholder="City / town / locality"
        autoComplete="off"
      />
      {cities.length > 0 && (
        <datalist id={listId}>
          {cities.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      )}
    </div>
  );
};

export default CitySelect;
