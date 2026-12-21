import React from "react";
import { FaPhoneAlt } from "react-icons/fa";
import { MdEmail } from "react-icons/md";
import { Link } from "react-router";
import { mailLink, siteConfig, telLink } from "../data/siteConfig";


const WelcomeSection = () => {
  return (
    <div className="px-5 py-16">
      {/* Top Section */}
      <div className="max-w-screen-xl mx-auto lg:px-4 flex flex-col md:flex-row md:items-center gap-10">
        {/* Image Section */}
        <div className="relative w-full md:w-1/2 mb-10 md:mb-0 h-[280px] sm:h-[340px] md:h-[380px] flex">
          <img
            src="/img1.png"
            alt="Couple 1"
            className="rounded-xl shadow-lg w-11/12 object-cover h-3/4"
          />
          <img
            src="/img2.png"
            alt="Couple 2"
            className="absolute bottom-[-20px] left-[30px] md:left-[50px] w-11/12 h-3/4 object-cover rounded-xl border-5 border-gold shadow-xl"
          />
        </div>

        {/* Text Section */}
        <div className="w-full md:w-1/2 text-left">
          <h2 className="text-4xl font-bold text-[#A67C2E] mb-2 subtitle-font">WELCOME TO</h2>
          <h3 className="text-3xl text-maroon font-semibold mb-4 subtitle-font">
            KAIRALI MATCH MAKERS
          </h3>
          <p className="text-gray-600 mb-4 poppins">
            Your search for a meaningful life partner begins here. At Kairali Match Makers, we bring together Malayalees and Kerala-origin families looking for meaningful matrimonial relationships. Whether you are from Kerala, living elsewhere in India or part of the global Malayalee community, our platform helps you discover profiles that match your preferences and expectations.
            <br />
            <Link to="/loginpage">
              Start your matrimonial journey today
              <span className="text-maroon font-medium underline cursor-pointer poppins mx-1">
                click here
              </span>
            </Link>{" "}
            to begin!
          </p>

          {/* Contact Info */}
          <div className="flex gap-10 flex-col md:flex-row justify-start mt-6">
            <a href={telLink()} className="flex items-center gap-2 hover:text-maroon transition-colors">
              <div className="bg-ink text-white p-2 rounded-full">
                <FaPhoneAlt />
              </div>
              <span>{siteConfig.phone}</span>
            </a>
            <a href={mailLink()} className="flex items-center gap-2 hover:text-maroon transition-colors">
              <div className="bg-ink text-white p-2 rounded-full">
                <MdEmail />
              </div>
              <span>{siteConfig.email}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WelcomeSection;
