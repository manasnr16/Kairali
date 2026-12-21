import { FaFacebookF, FaTwitter, FaWhatsapp } from "react-icons/fa";
import { siteConfig, whatsappLink } from "../data/siteConfig";

// Icon links to the accounts that are configured in siteConfig. Renders
// nothing at all (including `label`) when none are.
const SocialLinks = ({ label, className = "", linkClassName = "" }) => {
  const links = [
    { name: "Facebook", href: siteConfig.facebook, icon: <FaFacebookF aria-hidden="true" /> },
    { name: "Twitter", href: siteConfig.twitter, icon: <FaTwitter aria-hidden="true" /> },
    { name: "WhatsApp", href: whatsappLink(), icon: <FaWhatsapp aria-hidden="true" /> },
  ].filter((link) => link.href);

  if (!links.length) return null;

  return (
    <div className={className}>
      {label}
      {links.map(({ name, href, icon }) => (
        <a
          key={name}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Kairali Match Makers on ${name} (opens in a new tab)`}
          className={linkClassName}
        >
          {icon}
        </a>
      ))}
    </div>
  );
};

export default SocialLinks;
