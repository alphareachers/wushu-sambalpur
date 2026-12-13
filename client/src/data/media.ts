import type { Media } from "../types";

const base = import.meta.env.BASE_URL;

export const siteImages = {
  sanda: `${base}wushu.png`,
  training: `${base}wushu-training.webp`,
  taolu: `${base}taolu-forms.jpg`,
  traditional: `${base}traditional-wushu.jpg`,
  dojo: `${base}dojo-hall.jpg`,
  arena: `${base}championship-arena.jpg`,
  judges: `${base}judges-seminar.jpg`,
  camp: `${base}wushu-camp.jpg`,
};

export const sparring: Media = {
  src: siteImages.sanda,
  alt: "Two Wushu Sanda fighters competing in red and blue protective gear",
  kind: "photo",
};

export const training: Media = {
  src: siteImages.training,
  alt: "Group of Indian Wushu athletes practicing synchronized horse stances with coach supervision",
  kind: "photo",
};

export const taolu: Media = {
  src: siteImages.taolu,
  alt: "Wushu Taolu athlete executing an aerial kick with a jian straight sword",
  kind: "photo",
};

export const traditional: Media = {
  src: siteImages.traditional,
  alt: "Traditional Wushu practitioner holding a wooden staff in a deep low stance",
  kind: "photo",
};

export const dojo: Media = {
  src: siteImages.dojo,
  alt: "Indoor Sambalpur Wushu dojo hall with interlocking mats and weapon racks",
  kind: "photo",
};

export const arena: Media = {
  src: siteImages.arena,
  alt: "Indoor Wushu championship arena with illuminated red and gold lei tai platform",
  kind: "photo",
};

export const judges: Media = {
  src: siteImages.judges,
  alt: "Wushu technical referees and judges officiating at a championship scoring table",
  kind: "photo",
};

export const camp: Media = {
  src: siteImages.camp,
  alt: "Young Indian Wushu athletes practicing kicks and conditioning drills at a morning camp",
  kind: "photo",
};
