import React from "react";
import Slider from "react-slick";
import { Link } from "react-router";
import { FaArrowLeft, FaArrowRight } from "react-icons/fa";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";

const services = [
  {
    title: "Photo Gallery",
    sub: "Explore More...",
    image: "/img1.png",
    icon: "/photo-camera.png",
    to: "/#featured-profiles",
  },
  {
    title: "Browse Profiles",
    sub: "Explore More...",
    image: "/img2.png",
    icon: "/user.png",
    to: "/biodataspage",
  },
  {
    title: "Matrimony",
    sub: "Explore More...",
    image: "/img3.png",
    icon: "/gate.png",
    to: "/biodataspage",
  },
  {
    title: "All Services",
    sub: "Explore More...",
    image: "/img4.png",
    icon: "/hall.png",
    to: "/about",
  },
  {
    title: "Join Now",
    sub: "Start for free",
    image: "/img5.png",
    icon: "/couple.png",
    to: "/registerpage",
  },
  {
    title: "Celebrating Connections",
    sub: "Explore More...",
    image: "/img11.png",
    icon: "/love-birds-outline.png",
    noInvert: true,
    to: "/blog",
  },
];

const NextArrow = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label="Next slide"
    className="arrow next text-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
  >
    <FaArrowRight color="#7A1F2B" />
  </button>
);

const PrevArrow = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label="Previous slide"
    className="arrow prev text-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
  >
    <FaArrowLeft color="#7A1F2B" />
  </button>
);

const OurServices = () => {
  const settings = {
    infinite: true,
    centerMode: true,
    autoplay: true,
    autoplaySpeed: 2000,
    centerPadding: "40px",
    slidesToShow: 3,
    speed: 500,
    dots: true,
    nextArrow: <NextArrow />,
    prevArrow: <PrevArrow />,
    responsive: [
      {
        breakpoint: 2560,
        settings: {
          slidesToShow: 5,
          centerPadding: "30px",
        },
      },
      {
        breakpoint: 1480,
        settings: {
          slidesToShow: 5,
          centerPadding: "30px",
        },
      },
      {
        breakpoint: 1024,
        settings: {
          slidesToShow: 4,
          centerPadding: "20px",
        },
      },
      {
        breakpoint: 768,
        settings: {
          slidesToShow: 3,
          centerPadding: "0px",
        },
      },
      {
        breakpoint: 425,
        settings: {
          slidesToShow: 2,
          centerPadding: "0px",
        },
      },
      {
        breakpoint: 375,
        settings: {
          slidesToShow: 1,
          centerPadding: "0px",
        },
      },
    ],
  };

  return (
    <div className="bg-black py-16 text-white">
      <h2 className="text-center  subtitle-font text-[#C89B3C] ">Discover</h2>
      <h1 className="text-center text-3xl sm:text-4xl  font-bold subtitle-font text-[#C89B3C] ">Explore Kairali Match Makers</h1>
      <img src="/flower.png" alt="" loading="lazy" width="200" height="80" className="w-50 mx-auto mb-16" />

      <div className="relative px-2 sm:px-4 md:px-10">
        <div className="pb-8">
          <Slider {...settings}>
            {services.map((item, i) => (
              <div key={i} className="px-2">
                <Link
                  to={item.to}
                  className="block rounded-xl h-[320px] bg-center relative group overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  {/* Background Image with Zoom on Hover */}
                  <div
                    className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-110"
                    style={{ backgroundImage: `url(${item.image})` }}
                  ></div>


                  <div className="absolute inset-0 bg-black/50  rounded-xl transition-all duration-300 z-0"></div>

                  {/* Content */}
                  <div className="flex flex-col justify-center items-center p-6 text-center h-full relative z-10 transition-opacity duration-300 group-hover:opacity-0">
                    <img
                      src={item.icon}
                      alt=""
                      loading="lazy"
                      width="80"
                      height="80"
                      className={`w-20 h-20 mb-6 filter ${item.noInvert ? "border-white" : "invert border-black"} border-2 rounded-3xl p-4`}
                    />
                    <h3 className="text-2xl subtitle-font font-bold">{item.title}</h3>
                    <p className="text-sm text-gray-300">{item.sub}</p>
                  </div>
                </Link>
              </div>
            ))}
          </Slider>
        </div>
      </div>
    </div>
  );
};

export default OurServices;
