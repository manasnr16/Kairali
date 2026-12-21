import { useState } from "react";
import Slider from "react-slick";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { getInitials } from "../data/testimonials";

// The initials are always there; a verified photo is laid over them. So nothing
// moves while it loads, and nothing breaks if it cannot be loaded.
const TestimonialAvatar = ({ name, image, imageVerified }) => {
  const [failed, setFailed] = useState(false);
  const showPhoto = imageVerified === true && !!image && !failed;

  return (
    <div className="relative w-24 h-24 shrink-0 mx-auto rounded-full overflow-hidden bg-sand border-2 border-gold flex items-center justify-center">
      <span aria-hidden="true" className="text-2xl font-bold text-maroon select-none">{getInitials(name)}</span>
      {showPhoto && (
        <img
          src={image}
          alt={`Photo of ${name}`}
          loading="lazy"
          width="96"
          height="96"
          onError={() => setFailed(true)}
          className="absolute inset-0 w-full h-full object-cover bg-sand"
        />
      )}
    </div>
  );
};

// react-slick passes no onClick when there is nothing further in that direction.
const Arrow = ({ onClick, side, label, children }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={!onClick}
    aria-label={label}
    className={`absolute ${side} top-1/2 -translate-y-1/2 z-10 h-10 w-10 flex items-center justify-center rounded-full shadow-md bg-maroon text-white hover:bg-maroon-dark disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-gold`}
  >
    {children}
  </button>
);

// Not infinite on purpose: looping makes react-slick render hidden copies of
// the slides, and the same person would come round again after a few clicks.
const settings = {
  className: "testimonial-slider",
  infinite: false,
  speed: 500,
  slidesToShow: 3,
  slidesToScroll: 1,
  prevArrow: <Arrow side="left-0" label="Previous testimonial"><FaChevronLeft /></Arrow>,
  nextArrow: <Arrow side="right-0" label="Next testimonial"><FaChevronRight /></Arrow>,
  responsive: [
    { breakpoint: 1024, settings: { slidesToShow: 2 } },
    { breakpoint: 640, settings: { slidesToShow: 1 } },
  ],
};

const TestimonialCarousel = ({ testimonials }) => {
  if (!testimonials.length) return null;

  return (
    <div className="max-w-screen-xl mx-auto px-2 sm:px-4">
      <Slider {...settings}>
        {testimonials.map((t) => (
          <div key={t.id} className="h-full px-3 py-2">
            <figure className="h-full flex flex-col bg-white rounded-2xl border border-gray-200 shadow-sm px-10 py-6 text-center">
              <TestimonialAvatar name={t.name} image={t.image} imageVerified={t.imageVerified} />
              <blockquote className="mt-4 mb-5 text-gray-600 italic break-words">“{t.quote}”</blockquote>
              <figcaption className="mt-auto">
                <p className="text-lg font-semibold text-maroon subtitle-font break-words">{t.name}</p>
                <p className="text-sm text-gray-500">{t.detail}</p>
              </figcaption>
            </figure>
          </div>
        ))}
      </Slider>
    </div>
  );
};

export default TestimonialCarousel;
