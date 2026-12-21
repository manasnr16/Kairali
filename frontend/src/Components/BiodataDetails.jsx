import React, { useContext } from "react";
import { Link, useParams, useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import axiosInstance from "../Axios Instance/axios";
import RelatedProfiles from "./RelatedProfiles";
import ProfilePreview from "./ProfilePreview";
import Loader from "./Loader2";
import Swal from "sweetalert2";
import { AuthContext } from "../Contex/AuthProvider";


const BiodataDetails = () => {
  const { biodataId } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);

  const { data: biodata, isLoading, error, refetch } = useQuery({
    // Contact visibility depends on who is asking.
    queryKey: ["biodataDetails", biodataId, user?.email],
    queryFn: async () => {
      const res = await axiosInstance.get(`/biodatabyid/${biodataId}`);
      return res.data;
    },
    enabled: !!biodataId,
    // A missing profile will not appear by asking again.
    retry: (count, err) => !err.response && count < 2,
  });
  const handleFavourite = async (biodata) => {
    const { name, bioId } = biodata;

    try {
       await axiosInstance.post("/addfevorites", { bioId });

      Swal.fire({
        icon: 'success',
        title: 'Added!',
        text: `${name} has been added to your favourites.`,
        timer: 2000,
        showConfirmButton: false,
      });

    } catch (error) {
      if (error.response?.status === 409) {
        Swal.fire({
          icon: 'info',
          title: 'Already Added',
          text: `${name} is already in your favourites.`,
          timer: 2000,
          showConfirmButton: false,
        });
      } else {
        Swal.fire({
          icon: 'error',
          title: 'Oops...',
          text: error.response?.data?.message || 'Something went wrong while adding to favourites!',
        });
      }
    }
  };

  if (isLoading)
    return <Loader></Loader>
  if (error || !biodata) {
    const status = error?.response?.status;
    const buttonClass = "bg-maroon hover:bg-maroon-dark text-white px-5 py-2 rounded-lg";
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-4 text-center px-4 pt-32 pb-16">
        <p className="text-red-600 text-lg">
          {status === 404
            ? "This profile is no longer available."
            : error?.response?.data?.message || "We could not load this profile."}
        </p>
        {status === 403 ? (
          <Link to="/registerpage" className={buttonClass}>Finish Registration</Link>
        ) : status === 404 ? (
          <Link to="/biodataspage" className={buttonClass}>Browse Profiles</Link>
        ) : (
          <button type="button" onClick={() => refetch()} className={buttonClass}>Try Again</button>
        )}
      </div>
    );
  }

  return (
    <ProfilePreview
      biodata={biodata}
      onFavourite={handleFavourite}
      onRequestContact={(b) => navigate(`/checkout/${b.bioId}`)}
    >
      <div className="mt-10">
        <h2 className="text-xl font-semibold mb-4 text-gray-700">RELATED PROFILES</h2>
        <div className="grid grid-cols-1 gap-4">
          <RelatedProfiles bioId={biodata.bioId} biodataType={biodata.biodataType} />
        </div>
      </div>
    </ProfilePreview>
  );
};

export default BiodataDetails;
