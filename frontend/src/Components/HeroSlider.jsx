// components/HeroSlider.jsx
import { useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, EffectFade } from "swiper/modules";
import "swiper/css";
import "swiper/css/effect-fade";
import { useNavigate } from "react-router";
import { RELIGIONS } from "../data/biodataOptions";
import { EMPTY_FILTERS, filtersToParams } from "../Utils/biodataFilters";

const slides = [
  "/img1.png",
  "/img2.png",
  "/img3.png",
  "/img4.png",
];

const AGE_RANGES = ["18-25", "26-35", "36-45", "46+"];

const selectClass =
  "h-11 px-3 rounded text-black w-full border border-gray-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold";

const HeroSlider = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState({ biodataType: "", age: "", religion: "", region: "" });

  const handleChange = (e) => setSearch((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const { age, ...criteria } = search;
    const [minAge, maxAge] = age.split(/[-+]/).map(Number); // "46+" has no upper limit
    const params = filtersToParams({
      ...EMPTY_FILTERS,
      ...criteria,
      ...(minAge ? { minAge } : {}),
      ...(maxAge ? { maxAge } : {}),
    });
    navigate({ pathname: "/biodataspage", search: params.toString() });
  };

  return (
    <div className="relative w-full overflow-hidden max-w-[100vw]">
      {/* Swiper Slider */}
      <div className="absolute inset-0">
      <Swiper
        modules={[Autoplay, EffectFade]}
        effect="fade"
        loop
        autoplay={{ delay: 4000, disableOnInteraction: false }}
        className="h-full"
      >
        {slides.map((img, index) => (
          <SwiperSlide key={index}>
            <div
              className="w-full h-full bg-cover bg-center animate-zoom"
              style={{ backgroundImage: `url(${img})` }}
            ></div>
          </SwiperSlide>
        ))}
      </Swiper>
      </div>

      {/* Overlay content. It sets the height, so it can never be cut off behind the navbar. */}
      <div className="relative min-h-[max(640px,92vh)] md:min-h-[max(640px,95vh)] z-20 bg-gradient-to-b from-black/20 to-black/90 flex flex-col justify-center items-center text-center px-4 pt-32 pb-12 md:py-24 max-w-full">
        {/* Text */}
        <div className="text-white mb-8 max-w-[95vw]">
          <h1 className="text-3xl sm:text-4xl md:text-6xl font-bold subtitle-font break-words">
            Meet Your <span className="text-yellow-200">Life Partner</span>
          </h1>
          <p className="mt-2 text-sm w-10/12 mx-auto md:text-lg poppins">
            Discover meaningful matrimonial connections among Malayalees from Kerala, across India and around the world.
          </p>
        </div>

        {/* Search Form */}
        <div className="bg-gradient-to-r from-cream to-sand bg-opacity-10 p-6 md:p-5 rounded-lg w-full max-w-5xl mx-4">
          <form
            onSubmit={handleSubmit}
            aria-label="Find your match"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 w-full items-stretch"
          >
            <select name="biodataType" aria-label="I'm looking for" value={search.biodataType} onChange={handleChange} className={selectClass}>
              <option value="">I'm looking for</option>
              <option value="Male">Groom</option>
              <option value="Female">Bride</option>
            </select>
            <select name="age" aria-label="Age" value={search.age} onChange={handleChange} className={selectClass}>
              <option value="">Age</option>
              {AGE_RANGES.map((range) => <option key={range} value={range}>{range}</option>)}
            </select>
            <select name="religion" aria-label="Religion" value={search.religion} onChange={handleChange} className={selectClass}>
              <option value="">Religion</option>
              {RELIGIONS.map((religion) => <option key={religion} value={religion}>{religion}</option>)}
            </select>
            <select name="region" aria-label="Location" value={search.region} onChange={handleChange} className={selectClass}>
              <option value="">Location</option>
              <option value="kerala">Kerala</option>
              <option value="india">India</option>
              <option value="global">Outside India</option>
            </select>
            <button
              type="submit"
              className="sm:col-span-2 lg:col-span-1 bg-maroon hover:bg-maroon-dark h-11 text-white font-semibold rounded w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              Find Your Match
            </button>
          </form>
        </div>

        <p
          className="text-white text-[12px] md:text-base tracking-widest poppins mt-6"
          style={{ fontStyle: "italic" }}
        >
          Connecting Malayali Hearts Worldwide
        </p>
      </div>
    </div>
  );
};

export default HeroSlider;
