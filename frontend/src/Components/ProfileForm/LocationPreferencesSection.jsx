import { useFormContext, Controller } from "react-hook-form";
import { useMemo } from "react";
import LocationGroup from "../Location/LocationGroup";
import MultiSelect from "./MultiSelect";
import { RESIDENCE_CLASSIFICATIONS, QUALIFICATIONS, OCCUPATION_CATEGORIES, MARITAL_STATUSES } from "../../data/biodataOptions";
import { getCountries } from "../../data/locationService";
import { fieldClass } from "./fieldClass";

const Field = ({ label, required, className = "", children }) => (
  <div className={className}>
    <label className="block mb-2 font-medium text-gray-700">{label}{required && " *"}</label>
    {children}
  </div>
);

const LocationPreferencesSection = () => {
  const { register, control, formState: { errors } } = useFormContext();
  const countryNames = useMemo(() => getCountries().map((c) => c.name), []);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <LocationGroup prefix="native" title="Native / Permanent Location" countryRequired />
        <LocationGroup prefix="current" title="Current Residence" countryRequired />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Field label="Residence Classification">
          <select {...register("residenceClassification")} className={fieldClass(false)}>
            <option value="">Select classification</option>
            {RESIDENCE_CLASSIFICATIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </Field>
      </div>

      <fieldset className="border border-gray-200 rounded-lg p-4">
        <legend className="px-2 -ml-2 font-semibold text-ink">Partner Preferences</legend>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Min Preferred Age" required>
              <input
                type="number"
                min="18"
                max="99"
                {...register("preferredAgeMin", { min: 18, max: 99 })}
                className={fieldClass(errors.preferredAgeMin)}
              />
            </Field>
            <Field label="Max Preferred Age" required>
              <input
                type="number"
                min="18"
                max="99"
                {...register("preferredAgeMax", { min: 18, max: 99 })}
                className={fieldClass(errors.preferredAgeMax)}
              />
            </Field>
          </div>

          <Field label="Preferred Countries (optional, pick several)">
            <Controller
              name="preferredCountries"
              control={control}
              render={({ field }) => (
                <MultiSelect
                  options={countryNames}
                  value={field.value || []}
                  onChange={field.onChange}
                  placeholder="Search countries…"
                />
              )}
            />
          </Field>

          <Field label="Preferred Education">
            <select {...register("preferredEducation")} className={fieldClass(false)}>
              <option value="">No preference</option>
              {QUALIFICATIONS.map((q) => <option key={q} value={q}>{q}</option>)}
            </select>
          </Field>

          <Field label="Preferred Occupation">
            <select {...register("preferredOccupation")} className={fieldClass(false)}>
              <option value="">No preference</option>
              {OCCUPATION_CATEGORIES.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </Field>

          <Field label="Preferred Marital Status">
            <select {...register("preferredMaritalStatus")} className={fieldClass(false)}>
              <option value="">No preference</option>
              {MARITAL_STATUSES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </Field>
        </div>
      </fieldset>
    </div>
  );
};

export default LocationPreferencesSection;
