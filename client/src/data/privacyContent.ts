import type { PrivacyPolicyData } from "../types";

export const privacyContent: PrivacyPolicyData = {
  id: "privacy-policy",
  eyebrow: "DPDP Act 2023 Compliance",
  title: "Privacy & Data Protection Policy",
  lastUpdated: "2026-12-20",
  intro:
    "Sambalpur Wushu District Association respects the privacy of athletes, parents, coaches, and visitors under the Digital Personal Data Protection (DPDP) Act, 2023.",
  sections: [
    {
      id: "privacy-collection",
      badge: "01 · Data Collected",
      title: "Information Collected via Enquiry Form",
      points: [
        "Full name, Indian mobile phone number (+91), and optional email address.",
        "Selected enquiry topic, optional dojo listing details, and your enquiry message.",
        "Explicit consent confirmation flag and submission timestamp recorded at the time of enquiry.",
      ],
    },
    {
      id: "privacy-purpose",
      badge: "02 · Purpose & Retention",
      title: "How We Use and Retain Your Information",
      points: [
        "Contact details are used solely to respond to training, conditioning camp, coaching, or dojo affiliation enquiries.",
        "We do not sell, rent, or use visitor contact records for commercial marketing or automated profiling.",
        "Enquiry records are retained only as long as needed to resolve the request or maintain district sports records, and are periodically reviewed for deletion.",
      ],
    },
    {
      id: "privacy-third-party",
      badge: "03 · Third-Party Services",
      title: "External Services Embedded on This Site",
      points: [
        "Google Fonts is used to load display and body typography consistently across browsers.",
        "Google Maps is embedded on the Contact Us page using a sandboxed frame with a strict referrer policy.",
        "No third-party advertising trackers or behavioral analytics cookies are active on the public website.",
      ],
    },
    {
      id: "privacy-minors",
      badge: "04 · Minors Protection",
      title: "Protection of Under-18 Wushu Athletes",
      points: [
        "Under-18 athlete enquiries and camp registrations should be submitted or authorized by a parent or legal guardian.",
        "Public news, event results, and gallery entries must never publish personal phone numbers, home addresses, or exact dates of birth of minor athletes.",
        "Junior athlete names and competition photos are published only for legitimate sporting records with guardian consent.",
      ],
    },
    {
      id: "privacy-rights",
      badge: "05 · Your Rights",
      title: "Correction, Withdrawal & Erasure Requests",
      points: [
        "Visitors, athletes, and parents/guardians may request correction or deletion of enquiry records at any time.",
        "Submit data correction or erasure requests by contacting the District Office at sambalpurwushu@gmail.com or Near Kacheri Road, Sambalpur – 768001, Odisha.",
      ],
    },
  ],
  grievanceHeading: "Contact for Privacy & Data Requests",
  grievanceBody:
    "Write to our District Secretary or visit the Contact Us page referencing your enquiry name and date so we can update or erase your record promptly.",
};
