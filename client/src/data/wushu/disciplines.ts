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
    extendedDescription:
      "Taolu is the artistic and athletic showcase of modern Wushu, performed individually on an 8m × 14m carpeted competition floor. Judges evaluate routines across three panels out of 10.00 points: Group A scores movement quality and stance accuracy (5.00), Group B evaluates overall power, rhythm, and spirit (3.00), and Group C grades acrobatic difficulty leaps and balances known as Nandu (2.00).",
    highlights: [
      "Barehand Events: Changquan (Long Fist), Nanquan (Southern Fist), Taijiquan & Taijijian.",
      "Short Weapons: Dao (Broadsword), Jian (Double-Edged Straight Sword), Nandao (Southern Broadsword).",
      "Long Weapons: Gun (Staff), Qiang (Flexible Spear), Nangun (Southern Staff).",
    ],
    facts: [
      { label: "Competition Area", value: "8m × 14m Elastic Wushu Carpet" },
      { label: "Routine Duration", value: "1 min 20 sec+ (Taiji 3–4 min)" },
      { label: "Scoring System", value: "10.00 Scale (Quality A + Expression B + Nandu C)" },
    ],
  },
  {
    id: "discipline-sanda",
    number: "02",
    title: "Sanda / Sanshou (Combat)",
    tag: "Full-Contact · Lei Tai Ring · Strategy",
    image: sparring,
    body: "Fast-paced full-contact combat combining crisp boxing punches, high and low kicks, catches, and dynamic wrestling takedowns across weight categories on an elevated Lei Tai platform with protective gear.",
    extendedDescription:
      "Sanda ('free fighting') translates traditional Chinese combat mechanics into a modern full-contact ring sport. Fought on an elevated 8m × 8m Lei Tai platform without ropes, bouts test striking precision, leg-catch sweeps, and explosive Shuaijiao throws. Athletes score points for clean punches, kicks, throws, and pushing an opponent off the platform twice in a round.",
    highlights: [
      "Permitted Strikes: Boxing punches to head/torso and kicks to head, body, or thighs.",
      "Takedowns & Throws: Clean catches and rapid throws without prolonged ground grappling (max 3s clinch).",
      "Mandatory Safety Gear: Headguard, chest protector, mouthguard, shin/instep & boxing gloves.",
    ],
    facts: [
      { label: "Arena", value: "Elevated 8m × 8m Open Lei Tai Platform" },
      { label: "Match Format", value: "Best of 3 Rounds (2 minutes each, 1 min rest)" },
      {
        label: "Point Values",
        value: "Throw / Ring-Out (2 pts), Body/Head Kick (2 pts), Punch (1 pt)",
      },
    ],
  },
  {
    id: "discipline-traditional",
    number: "03",
    title: "Traditional Wushu (Kung Fu)",
    tag: "Lineage · Heritage · Weapon Mastery",
    image: traditional,
    body: "Classical martial lineages preserved across centuries, focusing on root stability, traditional weapons like wooden long staffs and broadswords, mental composure, and ethical martial virtue (Wude).",
    extendedDescription:
      "Traditional Wushu encompasses hundreds of time-honored regional styles passed through master-student lineages — from Northern Shaolin and Bajiquan to Hung Gar, Wing Chun, Xingyiquan, and Baguazhang. Governed internationally by the World Kungfu Championships, competition emphasizes authentic style character, structural rooting, traditional weaponry, and practical combat intent rather than compulsory acrobatic leaps.",
    highlights: [
      "Imitation & Animal Styles: Eagle Claw, Monkey, Praying Mantis, and Drunken Boxing.",
      "Internal Traditions: Yang/Chen Taijiquan, Xingyiquan, Baguazhang breath-power integration.",
      "Flexible & Traditional Weapons: Nine-section whip, rope dart, double broadswords, and fan.",
    ],
    facts: [
      { label: "Global Showcase", value: "IWUF World Kungfu Championships" },
      { label: "Technical Focus", value: "Authentic Stance Rooting, Power & Style Character" },
      { label: "Core Ethos", value: "Preservation of Historical Lineages & Wude" },
    ],
  },
  {
    id: "discipline-group",
    number: "04",
    title: "Group Wushu (Jiti & Synchronized Forms)",
    tag: "Synchronized Teams · Duilian · Squad Harmony",
    image: training,
    body: "Team-based synchronized forms (Jiti) and choreographed partner combat sets (Duilian) where multiple athletes execute unified stances, strikes, and formations in seamless rhythm and collective discipline.",
    extendedDescription:
      "Group Wushu brings together squad chemistry and choreographic precision through Jiti (6 or more athletes performing unified barehand or weapon formations) and Duilian (2–3 athletes executing high-speed pre-arranged empty-hand or weapon sparring). Judges reward razor-sharp timing, spatial transitions, and realistic attack-defense timing without hesitation.",
    highlights: [
      "Duilian (Choreographed Combat): Barehand vs. barehand, barehand vs. weapon, and armed duels.",
      "Jiti (Group Formation): Collective team synchronization, tempo changes, and dynamic spacing.",
      "Builds district squad unity, cadence timing, and stage poise for championships and demonstrations.",
    ],
    facts: [
      { label: "Formats", value: "Duilian (2–3 athletes) & Jiti (6+ team members)" },
      { label: "Key Judging Focus", value: "Timing, Choreography Realism & Synchronization" },
      { label: "Age Divisions", value: "Sub-Junior, Junior, and Senior Squads" },
    ],
  },
];
