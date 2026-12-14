import { useState } from "react";
import { ActionLink } from "../../../../shared/components/ui/ActionLink";
import type { HomeHeroCopy, HomeStatsCopy } from "../../../../types";

export function HomeHero({
  hero,
  stats,
  heroImageSrc,
  lightHeroSrc,
  dojoCount,
  medalCount,
  eventCount,
}: {
  hero: HomeHeroCopy;
  stats: HomeStatsCopy;
  heroImageSrc: string;
  lightHeroSrc: string;
  dojoCount: number;
  medalCount: number;
  eventCount: number;
}) {
  const [heroUnavailable, setHeroUnavailable] = useState(false);

  return (
    <>
      <section id="home-hero" className="hero">
        {heroUnavailable ? (
          <div className="empty-hero-pattern" aria-hidden="true" />
        ) : (
          <>
            <img
              className="hero-image hero-image-dark"
              src={heroImageSrc}
              alt={hero.imageAlt}
              fetchPriority="high"
              decoding="async"
              onError={() => setHeroUnavailable(true)}
            />
            <img
              className="hero-image hero-image-light"
              src={lightHeroSrc}
              alt=""
              fetchPriority="high"
              decoding="async"
            />
          </>
        )}
        <div className="hero-shade" aria-hidden="true" />
        <div className="wrap hero-content">
          <div className="hero-glass-box">
            <p className="hero-kicker">{hero.kicker}</p>
            <h1 className="populated-headline">
              {hero.headlineLead} <em>{hero.headlineEmphasis}</em>
            </h1>
            <p className="hero-lead">{hero.intro}</p>
            <div className="hero-actions">
              <ActionLink to="wushu">{hero.primaryCtaLabel}</ActionLink>
              <ActionLink to="about" secondary>
                {hero.secondaryCtaLabel}
              </ActionLink>
            </div>
          </div>
        </div>
      </section>

      <div className="impact-strip">
        <dl className="wrap stat-grid">
          {[
            {
              id: "stat-athletes",
              value: stats.registeredAthletesValue,
              label: stats.registeredAthletesLabel,
            },
            { id: "stat-dojos", value: `${dojoCount}`, label: stats.dojosLabel },
            { id: "stat-medals", value: `${medalCount}`, label: stats.medalsLabel },
            { id: "stat-events", value: `${eventCount}`, label: stats.eventsLabel },
          ].map((stat) => (
            <div key={stat.id}>
              <dd>{stat.value}</dd>
              <dt>{stat.label}</dt>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}
