import { mailLink, siteConfig, telLink } from "../data/siteConfig";
import SocialLinks from "./SocialLinks";

const TopBar = () => {
  return (
    <div className="bg-[#2B211C] ">
      <div className="max-w-screen-xl   mx-auto text-white text-sm px-4 py-2 hidden md:flex justify-between items-center font-poppins">
        {/* Left Side: Contact Info */}
        <div className="flex items-center gap-6">
          <a href={telLink()} className="flex items-center gap-1 hover:text-gold transition-colors duration-200">
            <span className="text-lg" aria-hidden="true">📞</span>
            <span>{siteConfig.phone}</span>
          </a>
          <a href={mailLink()} className="flex items-center gap-1 hover:text-gold transition-colors duration-200">
            <span className="text-lg" aria-hidden="true">✉️</span>
            <span>{siteConfig.email}</span>
          </a>
        </div>

        <SocialLinks
          className="flex items-center gap-4"
          linkClassName="hover:text-gold transition-colors duration-200"
        />
      </div>
    </div>
  );
};

export default TopBar;
