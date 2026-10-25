import { useEffect, useMemo, useRef, useState } from "react";
import { FaTimes, FaChevronDown } from "react-icons/fa";

// A searchable multi-select with removable chips — replaces the native
// <select multiple> (which needs ctrl/cmd-click and has no search, so it's
// unusable for a 190-country list) without pulling in a combobox library.
const MultiSelect = ({ options, value = [], onChange, placeholder = "Search…" }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef(null);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const filtered = useMemo(
    () => options.filter((o) => o.toLowerCase().includes(query.trim().toLowerCase())),
    [options, query]
  );

  const toggle = (option) => {
    onChange(value.includes(option) ? value.filter((v) => v !== option) : [...value, option]);
  };
  const remove = (option) => onChange(value.filter((v) => v !== option));

  return (
    <div ref={rootRef} className="relative">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {value.map((v) => (
            <span key={v} className="inline-flex items-center gap-1 bg-gold/15 text-maroon-dark text-xs font-medium pl-2 pr-1 py-1 rounded-full">
              {v}
              <button type="button" onClick={() => remove(v)} aria-label={`Remove ${v}`} className="hover:text-maroon">
                <FaTimes size={10} />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          placeholder={value.length ? "Add more…" : placeholder}
          className="w-full p-3 pr-9 rounded border border-gray-300 focus:outline-none focus:ring-2 focus:ring-gold"
        />
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle list"
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
        >
          <FaChevronDown className={`transition-transform ${open ? "rotate-180" : ""}`} size={12} />
        </button>
      </div>

      {open && (
        <ul className="absolute z-20 mt-1 w-full max-h-56 overflow-y-auto bg-white border border-gray-200 rounded-lg shadow-lg">
          {filtered.length ? (
            filtered.map((option) => (
              <li key={option}>
                <button
                  type="button"
                  onClick={() => toggle(option)}
                  className={`w-full text-left px-3 py-2 text-sm flex items-center gap-2 hover:bg-gold/10 ${
                    value.includes(option) ? "bg-gold/10 font-medium text-maroon-dark" : "text-gray-700"
                  }`}
                >
                  <input type="checkbox" readOnly checked={value.includes(option)} className="accent-maroon pointer-events-none" />
                  {option}
                </button>
              </li>
            ))
          ) : (
            <li className="px-3 py-2 text-sm text-gray-400">No matches</li>
          )}
        </ul>
      )}
    </div>
  );
};

export default MultiSelect;
