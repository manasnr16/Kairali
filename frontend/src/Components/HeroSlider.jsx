// components/HeroSlider.jsx
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, EffectFade } from "swiper/modules";
import "swiper/css";
import "swiper/css/effect-fade";
import { Link } from "react-router";

const slides = [
  "/img1.png",
  "/img2.png",
  "/img3.png",
  "/img4.png",
];

const HeroSlider = () => {
  return (
    <div className="relative w-full min-h-[640px] h-[92vh] md:h-[95vh] overflow-hidden max-w-[100vw]">
      {/* Swiper Slider */}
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

      {/* Overlay Content */}
      <div className="absolute inset-0 z-20 bg-gradient-to-b from-black/20 to-black/90 flex flex-col justify-center items-center text-center px-4 py-24 max-w-full">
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
          <form className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4 w-full items-stretch">
            <select className="h-11 px-3 rounded text-black w-full border border-gray-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold">
              <option>I'm looking for</option>
              <option>Groom</option>
              <option>Bride</option>
            </select>
            <select className="h-11 px-3 rounded text-black w-full border border-gray-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold">
              <option>Age</option>
              <option>18-25</option>
              <option>26-35</option>
              <option>36-45</option>
              <option>46+</option>
            </select>
            <select className="h-11 px-3 rounded text-black w-full border border-gray-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold">
              <option>Religion</option>
              <option>Hindu</option>
              <option>Christian</option>
              <option>Muslim</option>
              <option>Other</option>
            </select>
            <select className="h-11 px-3 rounded text-black w-full border border-gray-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold">
              <option>Location</option>
              <option>Kerala</option>
              <option>India</option>
              <option>Global</option>
            </select>
            <Link to="/biodataspage" className="w-full flex">
              <button
                type="submit"
                className="bg-maroon hover:bg-maroon-dark h-11 text-white font-semibold rounded w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                Find Your Match
              </button>
            </Link>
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
