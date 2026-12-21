import { useQuery } from "@tanstack/react-query";
import axiosInstance from "../Axios Instance/axios";


// Fetch Functions
const countBiodatas = async (params) => {
  const res = await axiosInstance.get("/biodatas", { params: { ...params, limit: 1 } });
  return res.data.total;
};

const fetchBiodataCounts = async () => {
  const [total, male, female] = await Promise.all([
    countBiodatas(),
    countBiodatas({ biodataType: "Male" }),
    countBiodatas({ biodataType: "Female" }),
  ]);
  return { total, male, female };
};

const fetchPremiumMembers = async () => {
  const res = await axiosInstance.get("/all-premium-members");
  return res.data;
};

const fetchContactRequests = async () => {
  const res = await axiosInstance.get("/all-contact-request");
  return res.data;
};

const fetchSuccessStories = async () => {
  const res = await axiosInstance.get("/success-story");
  return res.data;
};

// Public pages need only the stories; the rest below is admin-only data.
export const useSuccessStories = () =>
  useQuery({ queryKey: ["successStories"], queryFn: fetchSuccessStories });

// Admin dashboard numbers
export const useDashboardStats = () => {
  const { data: counts = { total: 0, male: 0, female: 0 }, isLoading: isLoadingBiodata } = useQuery({
    queryKey: ["biodataCounts"],
    queryFn: fetchBiodataCounts,
  });

  const { data: premiumMembers = [], isLoading: isLoadingPremium } = useQuery({
    queryKey: ["premiumMembers"],
    queryFn: fetchPremiumMembers,
  });

  const { data: contactRequests = [], isLoading: isLoadingContact } = useQuery({
    queryKey: ["contactRequests"],
    queryFn: fetchContactRequests,
  });

  const { data: successStories = [], isLoading: isLoadingMarriage } = useSuccessStories();

  // Stats Calculation
  const premiumBiodata = premiumMembers.length;
  const totalRevenue = contactRequests.length * 5;
  const marriageCount = successStories.length;

  return {
    premiumMembers,
    contactRequests,
    successStories,
    stats: {
      totalBiodata: counts.total,
      maleBiodata: counts.male,
      femaleBiodata: counts.female,
      premiumBiodata,
      totalRevenue,
      marriageCount,
    },
    loading: isLoadingBiodata || isLoadingPremium || isLoadingContact || isLoadingMarriage,
  };
};
