import React from 'react';
import { FaShareAlt } from 'react-icons/fa';
import { Link } from 'react-router';
import Avatar from '../../Components/Avatar';
import { shareProfile } from '../../Utils/shareProfile';

const BiodataCard = ({ data }) => {
    const details = [
        ['Marital Status', data.maritalStatus],
        ['Location', data.presentDivision],
        ['Age', data.age && `${data.age} years`],
        ['Profession', data.occupation],
    ];

    return (
        <div className="bg-white shadow-lg rounded-xl p-4 text-ink font-sans flex flex-col">
            <div className="flex items-center gap-4 mb-4">
                <Avatar src={data.profileImage} alt={data.name || 'Profile'} className="w-12 h-12 border" />
                <div className="min-w-0">
                    <p className="text-sm font-semibold">Biodata Id: <span className='text-maroon subtitle-font text-xl'>{data.bioId}</span> </p>
                    <p className="text-sm text-gray-600 uppercase break-words">{data.name}</p>
                </div>
            </div>

            <dl className="grid grid-cols-2 gap-2 text-sm">
                {details.map(([label, value]) => (
                    <React.Fragment key={label}>
                        <dt className="font-bold">{label}:</dt>
                        <dd className="break-words min-w-0">{value || 'Not specified'}</dd>
                    </React.Fragment>
                ))}
            </dl>

            <div className="flex justify-between gap-2 mt-auto pt-4">
                <button
                    type="button"
                    onClick={() => shareProfile(data.bioId)}
                    aria-label={`Share biodata ${data.bioId}`}
                    className="border rounded-full border-gold px-4 py-1 hover:bg-gold/20"
                >
                    <FaShareAlt size={23} aria-hidden="true" />
                </button>
                <Link
                    to={`/biodata/${data.bioId}`}
                    className="bg-maroon text-white px-3 py-2 rounded-full text-sm text-center hover:bg-maroon-dark"
                >
                    View Full Biodata
                </Link>
            </div>
        </div>
    );
};

export default BiodataCard;
