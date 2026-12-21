import React, { useMemo, useState } from "react";
import MemberCard from "./MemberCard";
import { useQuery } from "@tanstack/react-query";
import axiosInstance from "../Axios Instance/axios";
import Loader from "./Loader";

const PremiumMembers = () => {
  const [sortOrder, setSortOrder] = useState("asc");

  // Fetch premium members from backend API
  const { data: members = [], isLoading, isError } = useQuery({
    queryKey: ["allPremiumMembers"],
    queryFn: async () => {
      const res = await axiosInstance.get("/all-premium-members");
      return res.data;
    },
  });

  // Sort members by age according to sortOrder
  const sortedMembers = useMemo(() => {
    return [...members].sort((a, b) =>
      sortOrder === "asc" ? Number(a.age) - Number(b.age) : Number(b.age) - Number(a.age)
    );
  }, [members, sortOrder]);

  if (isLoading) return <Loader/>;
  if (isError) return <p className="text-center mt-10 text-red-600">Failed to load premium members.</p>;

  return (
    <section id="featured-profiles" className="py-20 scroll-mt-24">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex flex-col md:flex-row justify-between items-center mb-6">
          <div>
            <h4 className="text-[#A67C2E] text-lg subtitle-font font-bold text-center md:text-start">
              Featured Profiles
            </h4>
            <h2 className="text-3xl lg:text-4xl text-[#A67C2E] text-center md:text-start font-bold subtitle-font">
              Premium Members
            </h2>
            <p className="text-gray-500 mt-2 text-center md:text-start">
              Explore selected matrimonial profiles from the Malayalee community.
            </p>
          </div>
          <img src="/flower.png" alt="" loading="lazy" width="200" height="80" className="w-50 md:hidden" />

          <select
            onChange={(e) => setSortOrder(e.target.value)}
            value={sortOrder}
            aria-label="Sort premium members by age"
            className="border border-[#A67C2E] rounded px-3 py-1 mt-10 md:mt-0 w-[230px] focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <option value="asc">Sort by Age: Ascending</option>
            <option value="desc">Sort by Age: Descending</option>
          </select>
        </div>

        {sortedMembers.length === 0 && (
          <p className="text-center text-gray-500 py-8">Featured profiles will appear here soon.</p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {sortedMembers.map((member) => (
            <MemberCard key={member._id} member={member} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default PremiumMembers;
