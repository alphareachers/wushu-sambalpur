import type { ReactNode } from "react";
import { SectionBackdrop } from "./SectionBackdrop";

export function ScenicBand({
  id,
  image,
  lightImage,
  eyebrow,
  title,
  children,
}: {
  id?: string;
  image: string;
  lightImage?: string;
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scenic-band centered">
      <SectionBackdrop src={image} lightSrc={lightImage} />
      <div className="wrap">
        <div className="glass-panel">
          <p className="section-label">{eyebrow}</p>
          <h2>{title}</h2>
          {children}
        </div>
      </div>
    </section>
  );
}
