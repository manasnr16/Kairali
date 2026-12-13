import React, { useRef } from 'react';
import Slider from 'react-slick';
import { FaArrowLeft, FaArrowRight } from 'react-icons/fa';
import 'slick-carousel/slick/slick.css';
import 'slick-carousel/slick/slick-theme.css';

const testimonials = [
  {
    names: 'Devika & Nandhu',
    marriedOn: '20 Feb 2024',
    image: '/img3.png',
    quote:
      'Kairali Match Makers helped us find each other and made this journey truly memorable.',
  },
  {
    names: 'Maria & George',
    marriedOn: '12 Jan 2024',
    image: '/img4.png',
    quote:
      'From our very first conversation, we knew this was the beginning of something beautiful.',
  },
  {
    names: 'Megha & Vivek',
    marriedOn: '08 Mar 2024',
    image: '/img5.png',
    quote: 'Kairali made it easy to connect with someone who truly understood our values and expectations.',
  },
];

const CoupleTestimonials = () => {
  const sliderRef = useRef(null);

  const settings = {
    infinite: false,
    slidesToShow: 3,
    slidesToScroll: 1,
    speed: 500,
    arrows: false,
    autoplay: false,
    responsive: [
      {
        breakpoint: 1024,
        settings: { slidesToShow: 2 },
      },
      {
        breakpoint: 640,
        settings: { slidesToShow: 1 },
      },
    ],
  };

  return (
    <div className="pb-32 px-4 max-w-screen-xl mx-auto lg:px-4 relative">
      <Slider ref={sliderRef} {...settings} className="testimonial-slider">
        {testimonials.map((t, index) => (
          <div key={t.names} className="px-3 h-full">
            <div
              data-aos="fade-up"
              data-aos-delay={index * 150}
              className="h-full flex flex-col bg-white rounded-2xl shadow-md overflow-hidden"
            >
              <img
                src={t.image}
                alt={t.names}
                loading="lazy"
                width="400"
                height="256"
                className="w-full h-64 object-cover shrink-0"
              />
              <div className="p-6 flex flex-col grow">
                <span className="text-3xl text-gold-dark font-serif leading-none">“</span>
                <p className="text-gray-600 italic -mt-2">{t.quote}</p>
                <div className="mt-4 grow flex flex-col justify-end">
                  <h3 className="text-lg font-semibold text-maroon subtitle-font">
                    {t.names}
                  </h3>
                  <p className="text-sm text-gray-400">Married on {t.marriedOn}</p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </Slider>

      <button
        type="button"
        aria-label="Previous testimonial"
        onClick={() => sliderRef.current?.slickPrev()}
        className="absolute left-0 sm:-left-4 top-1/2 -translate-y-1/2 z-10 h-10 w-10 flex items-center justify-center bg-maroon text-white rounded-full shadow-md hover:bg-maroon-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
      >
        <FaArrowLeft />
      </button>
      <button
        type="button"
        aria-label="Next testimonial"
        onClick={() => sliderRef.current?.slickNext()}
        className="absolute right-0 sm:-right-4 top-1/2 -translate-y-1/2 z-10 h-10 w-10 flex items-center justify-center bg-maroon text-white rounded-full shadow-md hover:bg-maroon-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
      >
        <FaArrowRight />
      </button>
    </div>
  );
};

export default CoupleTestimonials;
