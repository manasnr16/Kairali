import { useFormContext } from "react-hook-form";
import ProfileImagesField from "../ProfileImagesField";
import { IMAGE_RULES } from "../../data/biodataOptions";

const PhotosPublishingSection = ({ uploadImage, uploading }) => {
  const { watch, setValue } = useFormContext();
  const images = watch("images") || [];

  return (
    <div>
      <label className="block mb-2 font-medium text-gray-700">
        Profile Images ({IMAGE_RULES.min}–{IMAGE_RULES.max}, at least 1 required to publish)
      </label>
      <ProfileImagesField
        images={images}
        uploadImage={uploadImage}
        uploading={uploading}
        onChange={(urls) => setValue("images", urls, { shouldValidate: true })}
      />
    </div>
  );
};

export default PhotosPublishingSection;
