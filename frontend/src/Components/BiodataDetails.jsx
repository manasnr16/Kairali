import React, { useContext } from "react";
import { useParams, useNavigate } from "react-router";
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
  const { user , authUser } = useContext(AuthContext);

  const Authemail = user?.email ;

  const { data: biodata, isLoading, isError } = useQuery({
    queryKey: ["biodata", biodataId],
    queryFn: async () => {
      const res = await axiosInstance.get(`/biodatabyid/${biodataId}`);
      return res.data;
    },
    enabled: !!biodataId,
  });
  const handleFavourite = async (biodata) => {
    const { name, presentDivision, occupation, bioId  } = biodata;

    const data = { name, presentDivision, occupation, bioId , Authemail };

    try {
       await axiosInstance.post("/addfevorites", data);

      // console.log(res)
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
          text: 'Something went wrong while adding to favourites!',
        });
        console.error("Add to favourites error:", error);
      }
    }
  };

  if (isLoading)
    return <Loader></Loader>
  if (isError || !biodata)
    return (
      <div className="text-center text-red-500 p-10">
        Failed to load biodata.
      </div>
    );

  return (
    <ProfilePreview
      biodata={biodata}
      isPremiumViewer={!!authUser?.isPremium}
      onFavourite={handleFavourite}
      onRequestContact={(b) => navigate(`/checkout/${b.bioId}`)}
    >
      <div className="mt-10">
        <h2 className="text-xl font-semibold mb-4 text-gray-700">RELATED PROFILES</h2>
        <div className="grid grid-cols-1 gap-4">
          <RelatedProfiles />
        </div>
      </div>
    </ProfilePreview>
  );
};

export default BiodataDetails;
