import { useCallback, useContext, useEffect, useState } from 'react';
import { AuthContext } from '../../../Contex/AuthProvider';
import axiosInstance from '../../../Axios Instance/axios';
import Swal from 'sweetalert2';
import ProfileFormLayout from '../../../Components/ProfileForm/ProfileFormLayout';
import { biodataToFormValues } from '../../../Components/ProfileForm/useProfileForm';

const EditBiodata = () => {
  const { uploadImage, uploading, user, refetchBiodata, refetchAuthUser } = useContext(AuthContext);
  const [isEditing, setIsEditing] = useState(false);
  const [initialValues, setInitialValues] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [loadFailed, setLoadFailed] = useState(false);

  const email = user?.email;
  const displayName = user?.displayName;

  const loadBiodata = useCallback(async () => {
    setLoadFailed(false);
    try {
      const res = await axiosInstance.get('/biodata', { params: { email } });
      if (res.data?.success) {
        setIsEditing(true);
        setInitialValues(biodataToFormValues(res.data.data));
      } else {
        setIsEditing(false);
        setInitialValues({ email, name: displayName || '' });
      }
    } catch {
      // Never fall back to an empty "create" form here: the member may well
      // have a biodata that just could not be loaded.
      setLoadFailed(true);
    }
  }, [email, displayName]);

  useEffect(() => {
    if (email) loadBiodata();
  }, [email, loadBiodata]);

  const onSave = async ({ values }) => {
    if (!email) return;
    setSubmitting(true);

    try {
      // The server takes the owner from the session, and works out the age and
      // the legacy division fields itself.
      if (isEditing) {
        await axiosInstance.patch(`/update-biodata/${encodeURIComponent(email)}`, values);
      } else {
        await axiosInstance.post('/add-biodata', values);
      }
      const wasEditing = isEditing;
      setIsEditing(true); // saving again must update, not create a second one
      await axiosInstance.patch(`/update-user-name/${encodeURIComponent(email)}`, { name: values.name });
      await Promise.all([refetchBiodata(), refetchAuthUser()]);

      Swal.fire({
        icon: 'success',
        title: 'Success!',
        text: wasEditing ? 'Biodata updated successfully.' : 'Biodata submitted successfully.',
        confirmButtonColor: '#7A1F2B',
        confirmButtonText: 'OK',
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Biodata not saved',
        text: error.response?.data?.message || 'We could not reach the server. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loadFailed) {
    return (
      <div className="px-4 py-16 text-center">
        <p className="text-red-600 mb-4">We could not load your biodata.</p>
        <button type="button" onClick={loadBiodata} className="bg-maroon hover:bg-maroon-dark text-white px-5 py-2 rounded-lg">
          Try Again
        </button>
      </div>
    );
  }

  if (!initialValues) {
    return <div className="px-4 sm:px-6 md:px-8 py-10 text-center text-gray-500">Loading…</div>;
  }

  return (
    <div className="px-4 sm:px-6 md:px-8 py-10">
      <h2 className="text-3xl font-semibold mb-12 text-center text-ink">
        {isEditing ? 'Edit Your Biodata' : 'Create Your Biodata'}
      </h2>

      <ProfileFormLayout
        mode="member"
        initialValues={initialValues}
        uploadImage={uploadImage}
        uploading={uploading}
        submitting={submitting}
        onSave={onSave}
      />
    </div>
  );
};

export default EditBiodata;
