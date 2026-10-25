import { useEffect } from "react";
import { useFormContext, Controller } from "react-hook-form";
import PhoneInput, { isValidPhoneNumber } from "react-phone-number-input";
import "react-phone-number-input/style.css";
import { MARITAL_STATUSES, MOTHER_TONGUES, RELIGIONS, RACES } from "../../data/biodataOptions";
import { composeHeight, computeAge } from "./useProfileForm";
import { fieldClass } from "./fieldClass";

const Field = ({ label, required, error, message = "This field is required.", className = "", children }) => (
  <div className={className}>
    <label className="block mb-2 font-medium text-gray-700">{label}{required && " *"}</label>
    {children}
    {error && <p className="text-red-500 text-xs mt-1">{message}</p>}
  </div>
);

const Select = ({ name, placeholder, options, register, error, required = false }) => (
  <select {...register(name, { required })} className={fieldClass(error)}>
    <option value="">{placeholder}</option>
    {options.map((o) => (
      <option key={o} value={o}>{o}</option>
    ))}
  </select>
);

const FEET = [4, 5, 6, 7];
const INCHES = Array.from({ length: 12 }, (_, i) => i);

const PersonalDetailsSection = () => {
  const { register, control, watch, setValue, formState: { errors } } = useFormContext();
  const dob = watch("dob");
  const heightFeet = watch("heightFeet");
  const heightInches = watch("heightInches");
  const height = watch("height");

  useEffect(() => {
    setValue("age", computeAge(dob), { shouldValidate: false });
  }, [dob, setValue]);

  useEffect(() => {
    const composed = composeHeight(heightFeet, heightInches);
    if (composed) setValue("height", composed, { shouldValidate: true });
  }, [heightFeet, heightInches, setValue]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <Field label="Biodata Type" required error={errors.biodataType}>
        <div className="flex gap-6">
          {["Male", "Female"].map((type) => (
            <label key={type} className="flex items-center gap-2 cursor-pointer">
              <input type="radio" value={type} {...register("biodataType", { required: true })} className="accent-maroon" />
              <span>{type}</span>
            </label>
          ))}
        </div>
      </Field>

      <Field label="Full Name" required error={errors.name}>
        <input
          {...register("name", {
            required: true,
            setValueAs: (v) => (typeof v === "string" ? v.trim() : v),
          })}
          className={fieldClass(errors.name)}
          placeholder="Full name"
        />
      </Field>

      <Field label="Mobile Number" required error={errors.mobile} message={errors.mobile?.message || "A valid mobile number is required."}>
        <Controller
          name="mobile"
          control={control}
          rules={{
            required: "A mobile number is required.",
            validate: (v) => (v && isValidPhoneNumber(v)) || "Enter a valid international mobile number.",
          }}
          render={({ field }) => (
            <PhoneInput
              {...field}
              international
              defaultCountry="IN"
              className={`rounded border px-3 py-2 ${errors.mobile ? "border-red-500" : "border-gray-300"}`}
            />
          )}
        />
      </Field>

      <Field
        label="Contact Email"
        required
        error={errors.email}
        message="A valid email is required."
      >
        <input
          type="email"
          {...register("email", { required: true, pattern: /^\S+@\S+\.\S+$/ })}
          className={fieldClass(errors.email)}
          placeholder="Member's contact email"
        />
      </Field>

      <Field label="Date of Birth" error={errors.dob} message="Enter a valid date of birth (not in the future).">
        <input
          type="date"
          max={new Date().toISOString().slice(0, 10)}
          {...register("dob", { validate: (v) => !v || new Date(v) <= new Date() })}
          className={fieldClass(errors.dob)}
        />
      </Field>

      <Field label="Age">
        <input
          type="text"
          readOnly
          {...register("age")}
          className={fieldClass(false, "bg-gray-100 cursor-not-allowed")}
          placeholder="Calculated from date of birth"
        />
      </Field>

      <Field label="Height" error={errors.height}>
        <div className="flex gap-3 items-center">
          <select {...register("heightFeet")} className={fieldClass(false)}>
            <option value="">ft</option>
            {FEET.map((f) => <option key={f} value={f}>{f} ft</option>)}
          </select>
          <select {...register("heightInches")} className={fieldClass(false)}>
            <option value="">in</option>
            {INCHES.map((i) => <option key={i} value={i}>{i} in</option>)}
          </select>
          <span className="text-sm text-gray-500 whitespace-nowrap">{height || "—"}</span>
        </div>
        <input type="hidden" {...register("height")} />
      </Field>

      <Field label="Weight (kg)">
        <input
          type="number"
          min="20"
          max="300"
          {...register("weight", { min: 20, max: 300 })}
          className={fieldClass(errors.weight)}
          placeholder="Optional"
        />
      </Field>

      <Field label="Marital Status">
        <Select name="maritalStatus" placeholder="Select marital status" options={MARITAL_STATUSES} register={register} />
      </Field>

      <Field label="Mother Tongue">
        <Select name="motherTongue" placeholder="Select mother tongue" options={MOTHER_TONGUES} register={register} />
      </Field>

      <Field label="Religion">
        <Select name="religion" placeholder="Select religion" options={RELIGIONS} register={register} />
      </Field>

      <Field label="Community">
        <input {...register("community")} className={fieldClass(false)} placeholder="Community (optional)" />
      </Field>

      <Field label="Complexion">
        <Select name="race" placeholder="Select complexion" options={RACES} register={register} />
      </Field>

      {/* fatherName/motherName are required to publish (enforced by
          getPublishErrors in useProfileForm.js when "Publish Profile" is
          clicked), but not required to save as a draft — so they're not
          wired to RHF's `required` rule, which would block a draft save. */}
      <Field label="Father's Name" required>
        <input {...register("fatherName")} className={fieldClass(false)} placeholder="Father's full name" />
      </Field>

      <Field label="Mother's Name" required>
        <input {...register("motherName")} className={fieldClass(false)} placeholder="Mother's full name" />
      </Field>
    </div>
  );
};

export default PersonalDetailsSection;
