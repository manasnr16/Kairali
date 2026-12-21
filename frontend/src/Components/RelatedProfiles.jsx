import React from "react";
import Slider from "react-slick";
import { Link } from "react-router";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { useQuery } from "@tanstack/react-query";
import axiosInstance from "../Axios Instance/axios";
import Avatar from "./Avatar";

// Custom arrow components for the slider
const arrowClass =
  "absolute top-[40%] z-10 bg-[#A67C2E] text-white shadow p-2 rounded-full cursor-pointer";

const PrevArrow = ({ onClick }) => (
  <button type="button" aria-label="Previous profiles" className={`${arrowClass} left-[-6px] md:left-[-15px]`} onClick={onClick}>
    <FaChevronLeft />
  </button>
);

const NextArrow = ({ onClick }) => (
  <button type="button" aria-label="Next profiles" className={`${arrowClass} right-[-6px] md:right-[-15px]`} onClick={onClick}>
    <FaChevronRight />
  </button>
);

const settings = {
  dots: false,
  infinite: false,
  speed: 500,
  slidesToShow: 3,
  slidesToScroll: 1,
  prevArrow: <PrevArrow />,
  nextArrow: <NextArrow />,
  responsive: [
    { breakpoint: 1280, settings: { slidesToShow: 2 } },
    { breakpoint: 1024, settings: { slidesToShow: 1 } },
  ],
};

// Other profiles of the same type (groom/bride) as the one being viewed.
const RelatedProfiles = ({ bioId, biodataType }) => {
  const { data: profiles = [], isLoading, isError } = useQuery({
    queryKey: ['relateds', biodataType],
    queryFn: async () => {
      const res = await axiosInstance.get('/biodatas', {
        params: { limit: 13, ...(biodataType ? { biodataType } : {}) },
      });
      return res.data.biodatas;
    },
    select: (all) => all.filter((profile) => profile.bioId !== bioId).slice(0, 12),
  });

  if (isLoading) {
    return <div className="text-center py-10">Loading...</div>;
  }

  if (isError) {
    return <div className="text-center py-10 text-red-600">Failed to load profiles</div>;
  }

  if (!profiles.length) {
    return <div className="text-center py-10 text-gray-500">No related profiles yet.</div>;
  }

  return (
    <div className="mt-2 min-w-0">
      <div className="relative px-4">
        {/* Re-keyed because slick keeps its old position when the slides change */}
        <Slider key={bioId} {...settings}>
          {profiles.map((profile) => (
            <div key={profile.bioId} className="px-2">
              <Link
                to={`/biodata/${profile.bioId}`}
                className="block rounded-xl overflow-hidden shadow-md relative bg-white"
              >
                <Avatar src={profile.profileImage} alt={profile.name} className="w-full h-64 !rounded-none" />
                {profile.age && (
                  <div className="absolute top-2 left-2 bg-white text-sm text-black px-2 py-1 rounded">
                    {profile.age} Years old
                  </div>
                )}
                <div className="bg-white py-3 px-2 text-center shadow mt-[-20px] relative z-10 mx-4 rounded-lg">
                  <p className="font-semibold text-maroon-dark text-base capitalize">{profile.name}</p>
                  <p className="text-sm text-gray-600">{profile.presentDivision || "Location not specified"}</p>
                </div>
              </Link>
            </div>
          ))}
        </Slider>
      </div>
    </div>
  );
};

export default RelatedProfiles;
