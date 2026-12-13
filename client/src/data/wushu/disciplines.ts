import type { WushuDisciplineItem } from "../../types";
import { sparring, taolu, traditional, training } from "../media";

export const wushuDisciplines: WushuDisciplineItem[] = [
  {
    id: "discipline-taolu",
    number: "01",
    title: "Taolu (Forms & Weapons)",
    tag: "Precision · Speed · Aerial Nandu",
    image: taolu,
    body: "Choreographed barehand routines (Changquan long-fist, Nanquan southern-fist, Taijiquan) and weapons (Jian straight sword, Dao broadsword, Gun staff, Qiang spear) scored on stance quality, power, rhythm, and acrobatic difficulty.",
  },
  {
    id: "discipline-sanda",
    number: "02",
    title: "Sanda / Sanshou (Combat)",
    tag: "Full-Contact · Lei Tai Ring · Strategy",
    image: sparring,
    body: "Fast-paced full-contact combat combining crisp boxing punches, high and low kicks, catches, and dynamic wrestling takedowns across weight categories on an elevated Lei Tai platform with protective gear.",
  },
  {
    id: "discipline-traditional",
    number: "03",
    title: "Traditional Wushu (Kung Fu)",
    tag: "Lineage · Heritage · Weapon Mastery",
    image: traditional,
    body: "Classical martial lineages preserved across centuries, focusing on root stability, traditional weapons like wooden long staffs and broadswords, mental composure, and ethical martial virtue (Wude).",
  },
  {
    id: "discipline-group",
    number: "04",
    title: "Group Wushu (Jiti & Synchronized Forms)",
    tag: "Synchronized Teams · Duilian · Squad Harmony",
    image: training,
    body: "Team-based synchronized forms (Jiti) and choreographed partner combat sets (Duilian) where multiple athletes execute unified stances, strikes, and formations in seamless rhythm and collective discipline.",
  },
];
