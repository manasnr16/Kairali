import React, { useState } from 'react';
import axiosInstance from '../Axios Instance/axios';
import { PHONE_FORMAT_HINT, toE164 } from '../Utils/phone';

// Saves the signed-in member's mobile number, which they can then log in with.
const MobileNumberForm = ({ initialNumber = '', submitLabel = 'Save', onSaved }) => {
  const [number, setNumber] = useState(initialNumber);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    const phone = toE164(number);
    if (!phone) {
      setError(PHONE_FORMAT_HINT);
      return;
    }
    setSaving(true);
    setError('');
    try {
      const { data } = await axiosInstance.patch('/users/phone', { phone });
      await onSaved(data.phone);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not save your number. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate>
      <input
        type="tel"
        inputMode="tel"
        placeholder="Mobile Number"
        aria-label="Mobile Number"
        autoComplete="tel"
        value={number}
        onChange={(e) => setNumber(e.target.value)}
        disabled={saving}
        className={`w-full p-3 border rounded focus:outline-none focus:ring-2 focus:ring-gold ${
          error ? 'border-red-500' : 'border-gray-300'
        }`}
      />
      <p className="text-xs text-gray-500 mt-1">Indian numbers need no country code.</p>
      {error && <p role="alert" className="text-red-500 text-xs mt-2">{error}</p>}
      <button
        type="submit"
        disabled={saving}
        className="w-full mt-4 bg-maroon hover:bg-maroon-dark disabled:opacity-60 text-white py-3 rounded transition duration-300 text-sm sm:text-base"
      >
        {saving ? 'Saving…' : submitLabel}
      </button>
    </form>
  );
};

export default MobileNumberForm;
