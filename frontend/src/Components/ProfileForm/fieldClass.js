// Shared input styling so every field across the sectioned profile form
// (and the location selectors it composes) looks consistent.
export const fieldClass = (hasError, extra = "") =>
  `w-full p-3 rounded border focus:outline-none focus:ring-2 focus:ring-gold ${
    hasError ? "border-red-500" : "border-gray-300"
  } ${extra}`;
