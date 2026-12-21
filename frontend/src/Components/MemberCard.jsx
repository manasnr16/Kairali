import React from "react";
import { Link } from "react-router";
import Avatar from "./Avatar";

const MemberCard = ({ member }) => {
  return (
    <div className="bg-white shadow rounded-xl p-6 text-center">
      <Avatar
        src={member.profileImage}
        alt={member.name}
        className="w-24 h-24 mx-auto border-4 border-gold"
      />
      <h3 className="text-lg font-bold mt-2">{member.name}</h3>
      <p className="text-maroon">{member.biodataType}</p>
      <p>Age: {member.age ?? "Not specified"}</p>
      <p>Location: {member.presentDivision || "Not specified"}</p>
      <p>Occupation: {member.occupation || "Not specified"}</p>

      <Link
        to={`/biodata/${member.bioId}`}
        className="inline-block mt-3 px-4 py-2 bg-maroon hover:bg-maroon-dark text-white rounded-full"
      >
        View Full Biodata
      </Link>

    </div >
  );
};

export default MemberCard;
