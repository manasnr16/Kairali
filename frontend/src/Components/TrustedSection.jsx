import TestimonialCarousel from './TestimonialCarousel';
import { memberTestimonials } from '../data/testimonials';

const TrustedSection = () => {
  return (
    <section className="py-16 mt-12">
      <div className="text-center mb-10 px-4 sm:px-6 lg:px-8">
        <h4 className="text-lg text-[#A67C2E] tracking-widest subtitle-font font-semibold">BUILT ON TRUST</h4>
        <h2 className="text-3xl sm:text-4xl font-bold subtitle-font  text-[#2B211C] mt-2">
          Meaningful Connections Begin With <span className="text-5xl font-extrabold">Trust</span>
        </h2>
        <p className="text-gray-500 mt-3 max-w-xl mx-auto">
          We believe matrimonial relationships should begin with authenticity, respect and genuine intentions.
        </p>
        <div className="flex justify-center mt-4">
          <img src="/flower.png" alt="" loading="lazy" width="208" height="80" className="w-52" />
        </div>
      </div>

      <TestimonialCarousel testimonials={memberTestimonials} />
    </section>
  );
};

export default TrustedSection;
