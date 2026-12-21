import React from "react";
import { Link } from "react-router";

const NotFoundPage = () => (
  <section className="min-h-[70vh] flex flex-col items-center justify-center text-center gap-4 px-4 pt-32 pb-16">
    <h1 className="text-3xl font-bold text-maroon subtitle-font">Page Not Found</h1>
    <p className="text-gray-600">The page you are looking for does not exist or has moved.</p>
    <Link to="/" className="bg-maroon hover:bg-maroon-dark text-white px-5 py-2 rounded-lg">Back to Home</Link>
  </section>
);

export default NotFoundPage;
