import { useState } from "react";
import { FaHeart } from "react-icons/fa";

// The photo a member submitted with a success story. `className` sets the size,
// for the photo and for the placeholder shown when it is missing or broken.
const StoryPhoto = ({ story, className }) => {
  const [failedUrl, setFailedUrl] = useState(null);
  const url = story.coupleImage;

  if (!url || failedUrl === url) {
    return (
      <div role="img" aria-label="No photo available" className={`flex items-center justify-center bg-sand text-gold text-5xl ${className}`}>
        <FaHeart aria-hidden="true" />
      </div>
    );
  }
  return (
    <img
      src={url}
      alt={`Submitted with the story “${story.title}”`}
      loading="lazy"
      onError={() => setFailedUrl(url)}
      className={`object-cover ${className}`}
    />
  );
};

export default StoryPhoto;
