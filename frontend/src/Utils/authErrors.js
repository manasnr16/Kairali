// Plain-language versions of the Firebase errors members can run into.
const MESSAGES = {
  "auth/invalid-credential": "Invalid email or password. Please try again.",
  "auth/wrong-password": "Invalid email or password. Please try again.",
  "auth/user-not-found": "Invalid email or password. Please try again.",
  "auth/invalid-email": "Please enter a valid email address.",
  "auth/user-disabled": "This account has been disabled. Please contact support.",
  "auth/too-many-requests": "Too many attempts. Please wait a few minutes and try again.",
  "auth/network-request-failed": "Network error. Please check your connection and try again.",
  "auth/email-already-in-use": "An account with this email already exists. Please log in instead.",
  "auth/weak-password": "Please choose a stronger password.",
};

export const describeAuthError = (error) =>
  MESSAGES[error?.code] || error?.response?.data?.message || "Something went wrong. Please try again.";
