export const DIVISIONS = [
  'Thiruvananthapuram', 'Kollam', 'Pathanamthitta', 'Alappuzha', 'Kottayam',
  'Idukki', 'Ernakulam', 'Thrissur', 'Palakkad', 'Malappuram',
  'Kozhikode', 'Wayanad', 'Kannur', 'Kasaragod',
];

export const HEIGHT_RANGES = [
  'Below 5\'0"',
  '5\'0" - 5\'3"',
  '5\'3" - 5\'6"',
  '5\'6" - 5\'9"',
  '5\'9" - 6\'0"',
  '6\'0" - 6\'3"',
  'Above 6\'3"',
];

// Values are in kg; the unit is added at display time.
export const WEIGHT_RANGES = [
  'Below 40',
  ...Array.from({ length: 12 }, (_, i) => `${40 + i * 5} - ${45 + i * 5}`),
  'Above 100',
];

export const OCCUPATIONS = [
  'Student',
  'Engineer',
  'Software Professional',
  'Doctor',
  'Nurse',
  'Pharmacist',
  'Teacher / Professor',
  'Lawyer',
  'Chartered Accountant',
  'Accountant',
  'Banking Professional',
  'Government Employee',
  'Police / Defence Services',
  'Architect',
  'Business / Entrepreneur',
  'Self Employed',
  'Farmer / Agriculture',
  'Mechanic / Technician',
  'Driver',
  'Hospitality / Hotel Management',
  'Marketing / Sales',
  'Designer / Creative',
  'Journalist / Media',
  'Researcher / Scientist',
  'Merchant Navy / Seafarer',
  'Gulf / Overseas Employee',
  'Homemaker',
  'Not Working',
  'Other',
];
// Label shown to users is "Complexion"; the export name and stored field
// (`race`) are kept as-is so existing profiles/API payloads stay compatible.
export const RACES = ['Fair', 'Medium', 'Dark'];

// Keep in sync with backend/utils/profileData.js (PROFILE_IMAGE_MIN / _MAX).
export const IMAGE_RULES = {
  min: 1,
  max: 5,
  maxSizeMB: 2,
  accept: ['image/jpeg', 'image/png', 'image/webp'],
};

export const MARITAL_STATUSES = ['Unmarried', 'Divorced', 'Widowed', 'Awaiting Divorce'];

export const MOTHER_TONGUES = [
  'Malayalam', 'Tamil', 'Kannada', 'Telugu', 'Hindi', 'English', 'Konkani', 'Other',
];

export const RELIGIONS = ['Hindu', 'Christian', 'Muslim', 'Other'];

export const QUALIFICATIONS = [
  'High School', 'Diploma', "Bachelor's Degree", "Master's Degree", 'Doctorate (PhD)',
  'Professional Certification', 'Other',
];

export const OCCUPATION_CATEGORIES = [
  'IT / Software', 'Engineering', 'Medical / Healthcare', 'Education', 'Legal',
  'Finance / Banking', 'Government / Public Sector', 'Defence / Police',
  'Business / Self Employed', 'Arts / Media / Design', 'Hospitality / Travel',
  'Skilled Trade', 'Agriculture', 'Homemaker', 'Student', 'Not Working', 'Other',
];

export const CURRENCIES = ['INR', 'USD', 'GBP', 'EUR', 'AED', 'SAR', 'QAR', 'CAD', 'AUD', 'SGD'];

export const RESIDENCE_CLASSIFICATIONS = [
  'India Resident', 'NRI', 'OCI', 'Foreign Citizen', 'Other / Not Specified',
];

// Kerala districts are the one hardcoded district layer the international
// location selector special-cases (see frontend/src/data/locationService.js);
// every other state/country gets a free-text district field instead.
export const KERALA_DISTRICTS = DIVISIONS;
