import { camp, dojo } from "../media";
import type { Dojo } from "../../types";

export const dojos: Dojo[] = [
  {
    id: "shaolin-kung-fu",
    title: "Shaolin Kung Fu Wushu Association",
    locality: "Hans Nagar",
    location: "Hans Nagar, Kacheri Road / Ring Road, Sambalpur – 768001 (Sample Address)",
    instructor: "Senior Coach Subash Behera",
    contact: "+91 00000 00001 (Sample)",
    training: "Sanda, Taolu, Self-Defense & Youth Camps • Mon–Sat, 6:00 AM & 5:30 PM.",
    image: dojo,
  },
  {
    id: "burla",
    title: "Burla Wushu Training Centre",
    locality: "Burla",
    location: "Burla Sports Ground Complex, Sambalpur – 768017",
    instructor: "Coach Rakesh Naik",
    contact: "+91 00000 00002 (Sample)",
    training:
      "Sub-Junior & Junior Taolu (Changquan, Nanquan) & Weapons • Mon–Sat, 6:00 AM – 8:00 AM.",
    image: camp,
  },
];
