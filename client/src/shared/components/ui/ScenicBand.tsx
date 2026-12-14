import type { ReactNode } from "react";
import type { BannerAlignment } from "../../../types";
import { SectionBackdrop } from "./SectionBackdrop";

export function ScenicBand({
  id,
  image,
  lightImage,
  lightAlign = "right",
  eyebrow,
  title,
  children,
}: {
  id?: string;
  image: string;
  lightImage?: string;
  lightAlign?: BannerAlignment;
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={`scenic-band centered light-align-${lightAlign}`}>
      <SectionBackdrop src={image} lightSrc={lightAlign === "split" ? undefined : lightImage} />
      <div className="wrap">
        {lightAlign === "split" && lightImage ? (
          <div className="split-story-banner">
            <div className="glass-panel">
              <p className="section-label">{eyebrow}</p>
              <h2>{title}</h2>
              {children}
            </div>
            <div className="split-showcase-frame">
              <img src={lightImage} alt="" loading="lazy" decoding="async" />
            </div>
          </div>
        ) : (
          <div className="glass-panel">
            <p className="section-label">{eyebrow}</p>
            <h2>{title}</h2>
            {children}
          </div>
        )}
      </div>
    </section>
  );
}
