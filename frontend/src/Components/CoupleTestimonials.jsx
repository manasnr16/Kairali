import TestimonialCarousel from "./TestimonialCarousel";
import { coupleTestimonials } from "../data/testimonials";

const CoupleTestimonials = () => (
  <div className="pb-32" data-aos="fade-up">
    <TestimonialCarousel testimonials={coupleTestimonials} />
  </div>
);

export default CoupleTestimonials;
