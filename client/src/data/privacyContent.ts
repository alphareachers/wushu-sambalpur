import type { PrivacyPolicyData } from "../types";

export const privacyContent: PrivacyPolicyData = {
  id: "privacy-policy",
  eyebrow: "Association Privacy Notice",
  title: "Privacy & Data Protection Policy",
  lastUpdated: "2026-12-23",
  intro:
    "Sambalpur Wushu District Association collects only the contact details visitors choose to submit through our enquiry form.",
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
      badge: "02 · Recipients & Retention",
      title: "Who Receives Data and How Long It Is Kept",
      points: [
        "Submitted enquiries are stored in MongoDB and shared only with authorized district association administrators whose role includes enquiry management permission.",
        "We do not sell, rent, or use visitor contact records for commercial marketing or automated profiling.",
        "Enquiry records stay in the association database until an authorized administrator resolves and deletes them or fulfills a deletion request.",
      ],
    },
    {
      id: "privacy-third-party",
      badge: "03 · Third-Party Services",
      title: "External Services Used by This Website",
      points: [
        "Resend is used to deliver submitted Contact Us enquiry notifications to authorized association administrators and password-recovery emails to admins.",
        "Cloudinary stores and serves official association photos and videos uploaded by authorized gallery managers.",
        "Google Fonts is used for typography, and Google Maps is embedded on the Contact Us page inside a sandboxed frame with a strict referrer policy.",
      ],
    },
    {
      id: "privacy-minors",
      badge: "04 · Minors Protection",
      title: "Under-18 Athletes & Public Records",
      points: [
        "Under-18 athlete enquiries and camp registrations should be submitted or authorized by a parent or legal guardian.",
        "Association editors are instructed never to publish personal phone numbers, home addresses, or exact dates of birth of minor athletes.",
        "Junior athlete names and competition photos should only be published for sporting records with parent or guardian permission.",
      ],
    },
    {
      id: "privacy-rights",
      badge: "05 · Your Rights",
      title: "Correction, Withdrawal & Erasure Requests",
      points: [
        "Visitors, athletes, and parents/guardians may request correction or deletion of enquiry records at any time.",
        "Submit data correction or erasure requests using the Contact Us form or the district office email listed on Contact Us.",
      ],
    },
  ],
  grievanceHeading: "Contact for Privacy & Data Requests",
  grievanceBody:
    "Write to our District Secretary via the Contact Us page or association email referencing your enquiry name and submission date so an administrator can update or delete your record.",
};
