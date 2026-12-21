// DRAFT TEXT — not legal advice and not legally approved.
//
// Statements about what the website does describe how it is actually built.
// Everything that is a business or legal decision is left as a marked gap:
// any text inside [[double brackets]] is highlighted on the page and must be
// confirmed by the business owner. When all gaps are filled and the text has
// been reviewed, set LEGAL_REVIEWED to true to remove the draft notice.
import { siteConfig } from "../../data/siteConfig";

export const LEGAL_REVIEWED = false;

export const privacyPolicy = {
  title: "Privacy Policy",
  intro:
    "This page explains what personal information Kairali Match Makers collects, who can see it, and the choices you have.",
  sections: [
    {
      heading: "Who we are",
      body: [
        "Kairali Match Makers is operated by [[registered business name, legal form and registered address]].",
      ],
    },
    {
      heading: "Information we collect",
      body: [
        "Account information: your name, email address and sign-in method. Passwords are handled by our sign-in provider; we do not receive or store them.",
        "Profile information you choose to add: date of birth, height, weight, marital status, religion, community, mother tongue, education, occupation, income, parents' names, native and current location, and partner preferences.",
        "Contact information: your mobile number and email address.",
        "Messages and activity: enquiries sent through our contact form, contact requests, shortlisted profiles and success stories you submit.",
        "Technical information: to prevent abuse, we keep a scrambled (hashed) form of your internet address for a short time when you use certain forms.",
      ],
    },
    {
      heading: "Photographs",
      body: [
        "Photos you upload appear on your profile. They are stored with an external image-hosting service, and anyone who has the direct link to a photo can open it.",
        "Removing a photo from your profile stops it from being shown on our website. Our staff then delete the stored copy from the image-hosting service. [[Confirm how quickly stored photos are deleted]]",
        "Only upload photos of yourself, or photos you have permission to use.",
      ],
    },
    {
      heading: "Who can see your information",
      body: [
        "Anyone visiting the website can see your profile summary: name, main photo, age, marital status, religion, profession and current location.",
        "Logged-in members can see your full profile, including your other photos, family details, education and partner preferences.",
        "Your mobile number and email address are shown only to premium members and to members whose contact request has been approved.",
        "Your full date of birth is never shown to other members; they see only your age.",
        "Our staff can see your full profile in order to run and moderate the service.",
        "Success stories you submit are public once our staff have approved them.",
      ],
    },
    {
      heading: "How we use your information",
      body: [
        "To create and display your matrimonial profile, and to help members find suitable matches.",
        "To verify your email address, process contact and membership requests, and answer your enquiries.",
        "To keep the service safe, for example by preventing spam and misuse.",
        "[[Confirm any other use, such as marketing messages, and the legal basis for each use]]",
      ],
    },
    {
      heading: "Third-party services",
      body: [
        "We rely on other companies to run this website: Google Firebase (sign-in), Google Fonts, an image-hosting service (ImgBB), a database provider, a website hosting provider and an email delivery provider. They process information on our behalf or as needed to provide their service.",
        "[[Confirm the list of providers, the countries where data is stored, and the agreements in place]]",
      ],
    },
    {
      heading: "How long we keep information",
      body: ["[[Confirm how long profiles, enquiries and inactive accounts are kept]]"],
    },
    {
      heading: "Security",
      body: [
        "Access to contact details and account functions is restricted on our servers, not just on the page. No online service can guarantee absolute security, so please share information thoughtfully.",
        "[[Confirm the procedure for notifying members about a data breach]]",
      ],
    },
    {
      heading: "Your rights and deletion requests",
      body: [
        "You can view and correct your profile at any time from your dashboard.",
        `To ask for a copy of your information, or for your profile and account to be deleted, email ${siteConfig.email} from your registered address. [[Confirm the response time and the rights that apply under the relevant data-protection law]]`,
      ],
    },
    {
      heading: "Age requirement",
      body: ["This service is only for people aged 18 or above. [[Confirm the minimum ages required by applicable marriage law]]"],
    },
    {
      heading: "Privacy enquiries",
      body: [
        `Email ${siteConfig.email} or call ${siteConfig.phone}. [[Name and contact details of the grievance or data-protection officer, if required]]`,
      ],
    },
  ],
};

export const termsOfService = {
  title: "Terms of Service",
  intro: "These terms describe the rules for using Kairali Match Makers.",
  sections: [
    {
      heading: "About the service",
      body: [
        "Kairali Match Makers is a matrimonial platform for Malayalees and Kerala-origin families. It is intended for people looking for marriage, not for casual dating.",
        "The service is operated by [[registered business name and registered address]].",
      ],
    },
    {
      heading: "Your account",
      body: [
        "You must be at least 18 years old and legally free to marry. [[Confirm eligibility conditions]]",
        "Use your own email address, keep your password private, and tell us promptly if you think someone else is using your account.",
        "Each person may have one profile.",
        "If you create a profile for a family member, you must have their consent.",
      ],
    },
    {
      heading: "Accuracy of profile information",
      body: [
        "Everything in your profile must be true, current and about you, including your marital status, age, occupation and photographs.",
        "Please update your profile when your circumstances change, and tell us when you are no longer looking for a match.",
      ],
    },
    {
      heading: "Acceptable use",
      body: [
        "Communicate respectfully, and use other members' details only to explore a possible marriage.",
        "Respect a member's decision not to continue a conversation.",
      ],
    },
    {
      heading: "Prohibited behaviour",
      body: [
        "Impersonating someone else or creating a false profile.",
        "Harassment, threats, discrimination, or obscene content.",
        "Asking members for money, or using the service for fraud or commercial promotion.",
        "Copying, publishing or selling members' information or photographs.",
        "Collecting data automatically or trying to bypass the website's security.",
      ],
    },
    {
      heading: "Membership and payments",
      body: [
        "Creating a profile is free. Premium membership is granted by our team on request, and contact requests are currently free of charge.",
        "[[Confirm premium plans, prices, taxes, renewal, cancellation and refund terms before any payment is collected]]",
      ],
    },
    {
      heading: "Suspension and termination",
      body: [
        "We may hide, suspend or remove a profile that breaks these terms or puts other members at risk.",
        "You can ask us to close your account at any time.",
        "[[Confirm the notice and appeal process]]",
      ],
    },
    {
      heading: "Limits of the service",
      body: [
        "We provide a place to discover profiles. We do not guarantee a match or a marriage.",
        "Members provide their own information. We confirm that a member controls their email address, but we do not verify identity, income, education, marital status or background. Please make your own enquiries before taking any decision.",
        "The service may occasionally be unavailable.",
      ],
    },
    {
      heading: "Liability",
      body: ["[[Limitation of liability wording, to be provided by legal counsel]]"],
    },
    {
      heading: "Disputes and governing law",
      body: [
        `Please contact us first at ${siteConfig.email} so that we can try to resolve the problem.`,
        "[[Governing law, courts with jurisdiction, and any arbitration process]]",
      ],
    },
    {
      heading: "Changes to these terms",
      body: ["[[Confirm how members will be told about changes]]"],
    },
  ],
};

export const safetyGuidelines = {
  title: "Safety Guidelines",
  intro:
    "Most people here are sincere, but please take care when you get to know someone new. These suggestions can help you and your family.",
  sections: [
    {
      heading: "Check who you are talking to",
      body: [
        "We confirm email addresses, but not identity, employment, marital status or background. Please verify these yourself.",
        "Have a video call early on, and check that details stay consistent over time.",
        "Confirm education, employment and marital status independently, and involve family members you trust.",
      ],
    },
    {
      heading: "Communicate safely",
      body: [
        "Take your time. Be careful with anyone who pushes for quick decisions or asks you to keep the contact secret from your family.",
        "Stop replying if a conversation makes you uncomfortable. You do not owe anyone an explanation.",
      ],
    },
    {
      heading: "Protect your personal information",
      body: [
        "Do not share your home address, workplace details, identity documents or bank information with someone you have only met online.",
        "Never share passwords or one-time codes (OTPs) with anyone, including people who say they work for us.",
        "Do not send private or intimate photos.",
      ],
    },
    {
      heading: "Never send money",
      body: [
        "Do not send money, gift cards or cryptocurrency to a prospective match, whatever the reason.",
        "Common stories include a medical emergency, a parcel or gift held at customs, travel or visa costs, and an investment that cannot fail.",
        "If you have lost money in India, report it immediately at cybercrime.gov.in or by calling the national cyber-crime helpline 1930. Elsewhere, contact your bank and the local police.",
      ],
    },
    {
      heading: "Recognise a suspicious account",
      body: [
        "Photos look like a model's, or appear elsewhere under another name.",
        "The person avoids video calls or meeting, and always has a reason.",
        "Details about work, family or location keep changing.",
        "They declare strong feelings very quickly, or soon mention money.",
      ],
    },
    {
      heading: "Meet safely",
      body: [
        "Meet in a busy public place for the first few meetings, ideally with a family member or friend.",
        "Tell someone you trust where you are going, whom you are meeting and when you will be back.",
        "Arrange your own transport, and leave whenever you feel uneasy.",
      ],
    },
    {
      heading: "Report abuse",
      body: [
        `Tell us about a suspicious or abusive member at ${siteConfig.email} or ${siteConfig.phone}. Include the biodata ID and, if possible, screenshots.`,
        "If you are in immediate danger, contact the police first. In India, dial 112.",
        "[[Confirm how quickly reports are reviewed]]",
      ],
    },
  ],
};
