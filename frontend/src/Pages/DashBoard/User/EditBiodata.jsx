import { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../../../Contex/AuthProvider';
import axiosInstance from '../../../Axios Instance/axios';
import Swal from 'sweetalert2';
import { useDashboardStats } from '../../../Utils/Utils';
import ProfileFormLayout from '../../../Components/ProfileForm/ProfileFormLayout';
import { biodataToFormValues } from '../../../Components/ProfileForm/useProfileForm';
import { deriveDivision } from '../../../data/locationService';

const EditBiodata = () => {
  const { uploadImage, uploading, user, biodata, refetchBiodata } = useContext(AuthContext);
  const { contactRequests } = useDashboardStats();
  const [isEditing, setIsEditing] = useState(false);
  const [initialValues, setInitialValues] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchBiodata = async () => {
      try {
        const res = await axiosInstance.get(`/biodata?email=${user?.email}`);
        if (res.data?.success) {
          setIsEditing(true);
          setInitialValues(biodataToFormValues(res.data.data));
        } else {
          setIsEditing(false);
          setInitialValues({});
        }
      } catch {
        setIsEditing(false);
        setInitialValues({});
      }
    };

    if (user?.email) fetchBiodata();
  }, [user]);

  const onSave = async ({ values }) => {
    if (!user?.email) return;
    setSubmitting(true);

    const data = {
      ...values,
      email: user.email,
      profileImage: values.images?.[0] || '',
      permanentDivision: deriveDivision({
        country: values.nativeCountry, state: values.nativeState, district: values.nativeDistrict, city: values.nativeCity,
      }),
      presentDivision: deriveDivision({
        country: values.currentCountry, state: values.currentState, district: values.currentDistrict, city: values.currentCity,
      }),
      expectedPartnerAge: values.preferredAgeMin,
    };
    // These are only used to drive the feet/inches selectors, not stored directly.
    delete data.heightFeet;
    delete data.heightInches;

    const updateName = { name: data.name };

    try {
      let res;

      if (isEditing) {
        res = await axiosInstance.patch(`/update-biodata/${user.email}`, data);
      } else {
        res = await axiosInstance.post('/add-biodata', data);
        await axiosInstance.patch(`/update-user-name/${user.email}`, updateName);
      }

      if (biodata) {
        await axiosInstance.patch(`/update-user-name/${user.email}`, updateName);

        if (Array.isArray(contactRequests)) {
          const hasRequest = contactRequests.some(
            (req) => req.requestEmail === user.email
          );

          if (hasRequest) {
            await axiosInstance.patch(`/update-contact-request-name/${user.email}`, updateName);
          }
        }
      }

      await refetchBiodata();

      if ((res?.status === 200 || res?.status === 201) && res?.data?.success !== false) {
        Swal.fire({
          icon: 'success',
          title: 'Success!',
          text: isEditing ? 'Biodata updated successfully.' : 'Biodata submitted successfully.',
          confirmButtonColor: '#7A1F2B',
          confirmButtonText: 'OK',
        });
      }
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Something went wrong';
      Swal.fire({
        icon: 'error',
        title: 'Oops...',
        text: message,
      });
    } finally {
      setSubmitting(false);
    }
  };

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
