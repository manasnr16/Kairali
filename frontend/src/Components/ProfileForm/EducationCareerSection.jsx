import { useFormContext } from "react-hook-form";
import { QUALIFICATIONS, OCCUPATIONS, OCCUPATION_CATEGORIES, CURRENCIES } from "../../data/biodataOptions";
import CountrySelect from "../Location/CountrySelect";
import { fieldClass } from "./fieldClass";

const Field = ({ label, required, className = "", children }) => (
  <div className={className}>
    <label className="block mb-2 font-medium text-gray-700">{label}{required && " *"}</label>
    {children}
  </div>
);

const EducationCareerSection = () => {
  const { register, formState: { errors } } = useFormContext();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <Field label="Highest Qualification">
        <select {...register("qualification")} className={fieldClass(false)}>
          <option value="">Select qualification</option>
          {QUALIFICATIONS.map((q) => <option key={q} value={q}>{q}</option>)}
        </select>
      </Field>

      <Field label="Degree / Specialization">
        <input {...register("specialization")} className={fieldClass(false)} placeholder="e.g. B.Tech Computer Science" />
      </Field>

      <Field label="Occupation Category">
        <select {...register("occupationCategory")} className={fieldClass(false)}>
          <option value="">Select category</option>
          {OCCUPATION_CATEGORIES.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      </Field>

      <Field label="Profession / Job Title" required>
        <select {...register("occupation")} className={fieldClass(errors.occupation)}>
          <option value="">Select occupation</option>
          {OCCUPATIONS.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      </Field>

      <Field label="Employer / Company">
        <input {...register("employer")} className={fieldClass(false)} placeholder="Optional" />
      </Field>

      <Field label="Industry">
        <input {...register("industry")} className={fieldClass(false)} placeholder="Optional" />
      </Field>

      <CountrySelect name="employmentCountry" label="Employment Country" />

      <div className="grid grid-cols-2 gap-3">
        <Field label="Annual Income">
          <input
            type="number"
            min="0"
            {...register("annualIncome", { min: 0 })}
            className={fieldClass(errors.annualIncome)}
            placeholder="Optional"
          />
        </Field>
        <Field label="Currency">
          <select {...register("incomeCurrency")} className={fieldClass(false)}>
            <option value="">Currency</option>
            {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
      </div>
    </div>
  );
};

export default EducationCareerSection;
