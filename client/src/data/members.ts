import type { Member } from "../types";

export const members: Member[] = [
  {
    id: "member-1",
    title: "Shri Rajesh Kumar Mishra",
    designation: "President (Sample)",
    bio: "Sample office bearer placeholder: Leads the association vision, institutional partnerships, and district growth strategy across Sambalpur.",
  },
  {
    id: "member-2",
    title: "Shri Debasis Panda",
    designation: "Vice President (Sample)",
    reportsTo: "member-1",
    bio: "Sample office bearer placeholder: Oversees district operations, inter-dojo coordination, and championship logistics.",
  },
  {
    id: "member-3",
    title: "Coach Subash Behera",
    designation: "General Secretary (Sample)",
    reportsTo: "member-1",
    bio: "Sample office bearer placeholder: Manages official state/national affiliations, trial records, and technical administration.",
  },
  {
    id: "member-4",
    title: "Smt. Rashmita Nayak",
    designation: "Joint Secretary (Sample)",
    reportsTo: "member-3",
    bio: "Sample office bearer placeholder: Coordinates athlete registration, women in Wushu initiatives, and camp scheduling.",
  },
  {
    id: "member-5",
    title: "Shri Pradeep Kumar Sahu",
    designation: "Treasurer (Sample)",
    reportsTo: "member-2",
    bio: "Sample office bearer placeholder: Maintains transparent financial records, tournament budgets, and athlete kit grants.",
  },
  {
    id: "member-6",
    title: "Coach Rakesh Naik",
    designation: "Chief Technical Director (Sample)",
    reportsTo: "member-3",
    bio: "Sample office bearer placeholder: Directs Sanda & Taolu coaching standards, referee seminars, and selection panels.",
  },
];
