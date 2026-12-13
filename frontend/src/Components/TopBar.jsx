import { FaFacebookF, FaTwitter, FaWhatsapp } from "react-icons/fa";

const TopBar = () => {
  return (
    <div className="bg-[#2B211C] ">
      <div className="max-w-screen-xl   mx-auto text-white text-sm px-4 py-2 hidden md:flex justify-between items-center font-poppins">
        {/* Left Side: Contact Info */}
        <div className="flex items-center gap-6">
          <span className="flex items-center gap-1">
            <span className="text-lg">📞</span>
            <span>+91 63629 46419</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="text-lg">✉️</span>
            <span>help@kairalimatchmakers.com</span>
          </span>
        </div>

       
        <div className="flex items-center gap-4">
          <a href="#" className="hover:text-gold transition-colors duration-200">
            <FaFacebookF />
          </a>
          <a href="#" className="hover:text-gold transition-colors duration-200">
            <FaTwitter />
          </a>
          <a href="#" className="hover:text-gold transition-colors duration-200">
            <FaWhatsapp />
          </a>
        </div>
      </div>
    </div>
  );
};

export default TopBar;
