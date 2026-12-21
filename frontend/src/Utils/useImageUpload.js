import { useCallback, useState } from "react";

// Sends photos to our own API, which checks them and passes them on to the
// image host. `client` is the axios instance of whoever is signed in (member or
// admin), `path` the matching endpoint.
//
// uploadImage(file) resolves to the hosted URL, or throws an Error whose
// message can be shown to the user.
const useImageUpload = (client, path) => {
  // A count, not a flag: with several uploads running at once, the first to
  // finish must not report the others as done.
  const [activeUploads, setActiveUploads] = useState(0);

  const uploadImage = useCallback(async (file) => {
    setActiveUploads((count) => count + 1);
    try {
      const { data } = await client.post(path, file, {
        headers: { "Content-Type": file.type },
        timeout: 60_000,
      });
      return data.url;
    } catch (error) {
      // No response at all means the network; otherwise the server says why.
      throw new Error(
        error.response ? error.response.data?.message || "Upload failed. Please retry." : "Connection problem. Please retry."
      );
    } finally {
      setActiveUploads((count) => count - 1);
    }
  }, [client, path]);

  return { uploadImage, uploading: activeUploads > 0 };
};

export default useImageUpload;
