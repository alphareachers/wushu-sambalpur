import { env } from "../../../../config/env";

export type SponsorConfig = {
  eyebrow: string;
  title: string;
  image: string;
  alt: string;
};

export const sponsorConfig: SponsorConfig = {
  eyebrow: "Recognized Sporting Ecosystem",
  title: "Affiliations & Institutional Partners",
  image: `${env.baseUrl}sponsors.webp`,
  alt: "Odisha Olympic Association, Sports and Youth Services Department Govt. of Odisha, SAI, Ministry of Youth Affairs and Sports, IOA, IOC, Wushu Association of India, and International Wushu Federation",
};

export function SponsorsSection() {
  return (
    <section className="sponsor-band" aria-labelledby="sponsor-title">
      <div className="wrap sponsor-inner">
        <div className="sponsor-label">
          <span className="sponsor-kicker">{sponsorConfig.eyebrow}</span>
          <strong id="sponsor-title">{sponsorConfig.title}</strong>
        </div>
        <div className="sponsor-strip-frame">
          <img src={sponsorConfig.image} alt={sponsorConfig.alt} />
        </div>
      </div>
    </section>
  );
}
