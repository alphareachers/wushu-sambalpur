import { arena, dojo, judges, taolu } from "./media";
import type { NewsItem } from "../types";

export const news: NewsItem[] = [
  {
    id: "state-championship",
    title: "32nd Odisha State Wushu Championship Concludes with Record Participation",
    date: "24 Aug 2026",
    summary:
      "Sambalpur squad competed across Sanda weight divisions and Taolu routines at the state championship.",
    body: "Athletes from across Odisha gathered for the 32nd Odisha State Wushu Championship featuring competitive Sanda bouts and contemporary Taolu barehand & weapon divisions. Representatives from the Sambalpur Wushu District Association turned in disciplined performances across Senior and Junior weight brackets, reinforcing Sambalpur’s growing presence in state-level Wushu.",
    image: arena,
    medals: [
      {
        athlete: "Rohan Pradhan",
        medal: "Gold",
        tier: "State",
        event: "32nd Odisha State Wushu Championship (Senior Men -65 kg Sanda)",
        trainingCentre: "Hans Nagar Wushu Centre",
        coach: "Coach S. Behera",
        year: "2026",
      },
      {
        athlete: "Sneha Patel",
        medal: "Silver",
        tier: "State",
        event: "32nd Odisha State Wushu Championship (Junior Girls Taolu)",
        trainingCentre: "Burla Wushu Training Centre",
        coach: "Coach R. Naik",
        year: "2026",
      },
    ],
  },
  {
    id: "governance-reforms",
    title: "Wushu Association of Odisha Adopts Governance Reforms",
    date: "14 Oct 2026",
    summary:
      "Updated administrative transparency, trial documentation, and district unit standards ratified.",
    body: "At the Special General Body Meeting, the Wushu Association of Odisha adopted modernized governance standards covering athlete registration, transparent district selection documentation, annual coach licensing, and safe-sport guidelines across every affiliated district unit including Sambalpur.",
    image: dojo,
  },
  {
    id: "judges-seminar",
    title: "Odisha State Wushu Judges Seminar 2026 Completed",
    date: "18 Jul 2026",
    summary:
      "Technical officials refreshed IWUF Nandu scoring deductions and Lei Tai Sanda officiating rules.",
    body: "Referees, mat judges, and technical directors from Sambalpur and neighboring districts completed the 2026 Odisha State Wushu Judges Seminar. Sessions covered updated IWUF Taolu difficulty (Nandu) evaluation, compulsory deduction criteria, and Sanda ring safety protocols ahead of the upcoming championship season.",
    image: judges,
  },
  {
    id: "dibyakanti-oram",
    title: "Sambalpur's Dibyakanti Oram Shines at National & Khelo India Wushu Meets",
    date: "01 Aug 2024",
    summary:
      "Earned Bronze medals in Junior Changquan Taolu at the 23rd Junior Nationals and Khelo India League.",
    body: "Representing Odisha from the Sambalpur District Unit, Dibyakanti Oram captured Bronze medals in Junior Changquan Taolu at both the 23rd Junior National Wushu Championship in Coimbatore and the Khelo India Women's Wushu League (South Zone) in Bagalkot, inspiring a new generation of young female athletes across Sambalpur dojos.",
    image: taolu,
    medals: [
      {
        athlete: "Dibyakanti Oram",
        medal: "Bronze",
        tier: "National",
        event: "23rd Junior National Wushu Championship, Coimbatore",
        trainingCentre: "Sambalpur District Unit",
        coach: "WAO Coaching Panel",
        year: "2024",
      },
      {
        athlete: "Dibyakanti Oram",
        medal: "Bronze",
        tier: "National",
        event: "Khelo India Women's Wushu League (South Zone), Bagalkot",
        trainingCentre: "Sambalpur District Unit",
        coach: "WAO Coaching Panel",
        year: "2024",
      },
    ],
  },
];
