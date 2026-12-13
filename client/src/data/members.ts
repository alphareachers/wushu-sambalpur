import type { Member } from "../types";

export const members: Member[] = [
  {
    id: "member-1",
    title: "Shri Rajesh Kumar Mishra",
    designation: "President",
    bio: "Leads the association vision, institutional partnerships, and district growth strategy across Sambalpur.",
  },
  {
    id: "member-2",
    title: "Shri Debasis Panda",
    designation: "Vice President",
    reportsTo: "member-1",
    bio: "Oversees district operations, inter-dojo coordination, and championship logistics.",
  },
  {
    id: "member-3",
    title: "Coach Subash Behera",
    designation: "General Secretary",
    reportsTo: "member-1",
    bio: "Manages official state/national affiliations, trial records, and technical administration.",
  },
  {
    id: "member-4",
    title: "Smt. Rashmita Nayak",
    designation: "Joint Secretary",
    reportsTo: "member-3",
    bio: "Coordinates athlete registration, women in Wushu initiatives, and camp scheduling.",
  },
  {
    id: "member-5",
    title: "Shri Pradeep Kumar Sahu",
    designation: "Treasurer",
    reportsTo: "member-2",
    bio: "Maintains transparent financial records, tournament budgets, and athlete kit grants.",
  },
  {
    id: "member-6",
    title: "Coach Rakesh Naik",
    designation: "Chief Technical Director",
    reportsTo: "member-3",
    bio: "Directs Sanda & Taolu coaching standards, referee seminars, and selection panels.",
  },
];
