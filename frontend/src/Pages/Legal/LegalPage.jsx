import React from "react";
import { LEGAL_REVIEWED, privacyPolicy, safetyGuidelines, termsOfService } from "./legalContent";

// Highlights [[gaps the business owner still has to confirm]].
const withGaps = (text) =>
  text.split(/(\[\[.+?\]\])/).map((part, i) =>
    part.startsWith("[[") ? (
      <mark key={i} className="bg-gold/30 text-maroon-dark rounded px-1">
        To be confirmed by the business owner: {part.slice(2, -2)}
      </mark>
    ) : (
      part
    )
  );

const LegalPage = ({ content }) => (
  <section className="bg-[#FBF6EC] py-32 px-4 min-h-[70vh]">
    <div className="max-w-3xl mx-auto">
      <h1 className="text-3xl sm:text-4xl font-bold text-ink mb-4 text-center">{content.title}</h1>
      <p className="text-gray-600 text-lg text-center mb-8">{content.intro}</p>

      {!LEGAL_REVIEWED && (
        <p role="note" className="bg-gold/20 text-maroon-dark text-sm rounded-lg px-4 py-3 mb-8">
          <strong>Draft.</strong> This page is awaiting review by Kairali Match Makers and has not been legally
          approved. Highlighted passages are still to be confirmed.
        </p>
      )}

      <div className="bg-white rounded-2xl shadow-sm p-6 sm:p-10 space-y-8">
        {content.sections.map(({ heading, body }, i) => (
          <section key={heading}>
            <h2 className="text-xl font-semibold text-maroon mb-3">
              {i + 1}. {heading}
            </h2>
            {body.length > 1 ? (
              <ul className="list-disc pl-5 space-y-2 text-gray-600 leading-relaxed break-words">
                {body.map((text) => <li key={text}>{withGaps(text)}</li>)}
              </ul>
            ) : (
              <p className="text-gray-600 leading-relaxed break-words">{withGaps(body[0])}</p>
            )}
          </section>
        ))}
      </div>
    </div>
  </section>
);

export const PrivacyPolicyPage = () => <LegalPage content={privacyPolicy} />;
export const TermsOfServicePage = () => <LegalPage content={termsOfService} />;
export const SafetyGuidelinesPage = () => <LegalPage content={safetyGuidelines} />;
