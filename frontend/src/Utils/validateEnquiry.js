// Keep in sync with backend/routes/contactEnquiries.js.
export const ENQUIRY_LIMITS = { name: 100, email: 254, messageMin: 10, message: 2000 };

// Returns { field: message } for every invalid field of the contact form.
export function validateEnquiry({ name, email, message }) {
  const errors = {};
  if (!name.trim()) errors.name = "Please enter your name";

  if (!email.trim()) errors.email = "Please enter your email";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = "Please enter a valid email address";

  if (!message.trim()) errors.message = "Please enter your message";
  else if (message.trim().length < ENQUIRY_LIMITS.messageMin) {
    errors.message = `Message must be at least ${ENQUIRY_LIMITS.messageMin} characters`;
  }
  return errors;
}
