import React, { useState } from 'react';
import { RELIGIONS } from '../../data/biodataOptions';
import { AGE_MAX, AGE_MIN, EMPTY_FILTERS, changeLocation, locationOptions, visibleLevels } from '../../Utils/biodataFilters';

const LEVEL_LABELS = {
    country: ['Country', 'All Countries'],
    state: ['State', 'All States'],
    district: ['District', 'All Districts'],
    city: ['City', 'All Cities'],
};

const selectClass = 'w-full mb-4 border rounded p-2';

// Edits a private draft of the filters; nothing is searched until "Apply".
const BiodataFilters = ({ initialFilters, locations, onApply, onReset }) => {
    const [draft, setDraft] = useState(initialFilters);
    const [openOnMobile, setOpenOnMobile] = useState(false);

    const set = (key, value) => setDraft((prev) => ({ ...prev, [key]: value }));
    const setLocation = (key, value) => setDraft((prev) => changeLocation(locations, prev, key, value));

    const handleSubmit = (e) => {
        e.preventDefault();
        setOpenOnMobile(false);
        onApply(draft);
    };

    const handleReset = () => {
        setDraft(EMPTY_FILTERS);
        onReset();
    };

    return (
        <form onSubmit={handleSubmit} aria-label="Filter profiles" className="bg-white p-4 mt-2 rounded shadow self-start">
            <h2 className="hidden md:block text-2xl uppercase mb-4 font-semibold text-center">Filter Profiles</h2>
            <button
                type="button"
                onClick={() => setOpenOnMobile((open) => !open)}
                aria-expanded={openOnMobile}
                className="md:hidden w-full text-xl uppercase font-semibold text-center"
            >
                Filter Profiles {openOnMobile ? '▴' : '▾'}
            </button>

            <div className={`${openOnMobile ? 'block mt-4' : 'hidden'} md:block`}>
                <p>Age Range: {draft.minAge} - {draft.maxAge === AGE_MAX ? `${AGE_MAX}+` : draft.maxAge}</p>
                <input
                    type="range"
                    aria-label="Minimum age"
                    min={AGE_MIN}
                    max={AGE_MAX}
                    value={draft.minAge}
                    onChange={(e) => set('minAge', Math.min(+e.target.value, draft.maxAge))}
                    className="w-full mb-2 accent-maroon"
                />
                <input
                    type="range"
                    aria-label="Maximum age"
                    min={AGE_MIN}
                    max={AGE_MAX}
                    value={draft.maxAge}
                    onChange={(e) => set('maxAge', Math.max(+e.target.value, draft.minAge))}
                    className="w-full mb-4 accent-maroon"
                />

                <label htmlFor="filter-type">Profile Type</label>
                <select id="filter-type" value={draft.biodataType} onChange={(e) => set('biodataType', e.target.value)} className={selectClass}>
                    <option value="">All</option>
                    <option value="Male">Groom</option>
                    <option value="Female">Bride</option>
                </select>

                <label htmlFor="filter-religion">Religion</label>
                <select id="filter-religion" value={draft.religion} onChange={(e) => set('religion', e.target.value)} className={selectClass}>
                    <option value="">All Religions</option>
                    {RELIGIONS.map((religion) => <option key={religion} value={religion}>{religion}</option>)}
                </select>

                <label htmlFor="filter-region">Current Location</label>
                <select id="filter-region" value={draft.region} onChange={(e) => setLocation('region', e.target.value)} className={selectClass}>
                    <option value="">All Locations</option>
                    <option value="kerala">Kerala</option>
                    <option value="india">India</option>
                    <option value="global">Outside India</option>
                </select>

                {visibleLevels(draft.region).map((level) => {
                    const [label, allLabel] = LEVEL_LABELS[level];
                    const options = locationOptions(locations, draft, level);
                    const current = draft[level];
                    // A value that came from a shared link stays visible even if no
                    // profile currently has it.
                    const selected = options.find((o) => o.toLowerCase() === current.toLowerCase()) ?? current;
                    return (
                        <React.Fragment key={level}>
                            <label htmlFor={`filter-${level}`}>{label}</label>
                            <select
                                id={`filter-${level}`}
                                value={selected}
                                onChange={(e) => setLocation(level, e.target.value)}
                                className={selectClass}
                            >
                                <option value="">{allLabel}</option>
                                {selected && !options.includes(selected) && <option value={selected}>{selected}</option>}
                                {options.map((option) => <option key={option} value={option}>{option}</option>)}
                            </select>
                        </React.Fragment>
                    );
                })}

                <button type="submit" className="w-full bg-maroon text-white py-2 rounded hover:bg-maroon-dark">
                    Apply Filters
                </button>
                <button type="button" onClick={handleReset} className="w-full mt-2 border border-maroon text-maroon py-2 rounded hover:bg-maroon/10">
                    Clear Filters
                </button>
            </div>
        </form>
    );
};

export default BiodataFilters;
