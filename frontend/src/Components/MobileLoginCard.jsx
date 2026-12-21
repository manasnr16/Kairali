import React, { useContext, useState } from 'react';
import { FaMobileAlt } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { AuthContext } from '../Contex/AuthProvider';
import MobileNumberForm from './MobileNumberForm';
import { formatPhone } from '../Utils/phone';

// Shows the mobile number the member can log in with, and lets them add or
// change it. Accounts created before mobile numbers were asked for have none.
const MobileLoginCard = () => {
  const { authUser, refetchAuthUser } = useContext(AuthContext);
  const [editing, setEditing] = useState(false);
  const phone = authUser?.phone || '';

  const onSaved = async () => {
    await refetchAuthUser();
    setEditing(false);
    toast.success('Mobile number saved');
  };

  return (
    <div className={`rounded-2xl shadow-sm border p-5 sm:p-6 ${phone ? 'bg-white border-gray-100' : 'bg-gold/10 border-gold'}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <FaMobileAlt className="text-gold text-xl shrink-0" />
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide">Mobile number for login</p>
            <p className="text-ink font-medium">
              {phone ? formatPhone(phone) : 'Add your mobile number to log in with it and your password.'}
            </p>
          </div>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="px-4 py-2 rounded border border-maroon text-maroon hover:bg-maroon hover:text-white transition text-sm"
          >
            {phone ? 'Change' : 'Add mobile number'}
          </button>
        )}
      </div>
      {editing && (
        <div className="mt-4 max-w-sm">
          <MobileNumberForm initialNumber={phone} onSaved={onSaved} />
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="mt-3 text-sm text-gray-500 hover:text-maroon"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
};

export default MobileLoginCard;
