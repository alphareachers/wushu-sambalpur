import { homeDisplaySettings } from "../../../config/siteSettings";
import { getAchievementTiers, getMedalWinners } from "../../../services/achievementsService";
import { getDojos } from "../../../services/dojosService";
import { getEvents, getUpcomingEvents } from "../../../services/eventsService";
import { getGalleryAlbums } from "../../../services/galleryService";
import { getSiteImages } from "../../../services/mediaService";
import { getNewsSorted } from "../../../services/newsService";
import { getRecognitions } from "../../../services/recognitionsService";
import { getHomeContent } from "../../../services/siteContentService";
import { Cards } from "../../../shared/components/cards/Cards";
import { ActionLink } from "../../../shared/components/ui/ActionLink";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { ScenicBand } from "../../../shared/components/ui/ScenicBand";
import { SectionBackdrop } from "../../../shared/components/ui/SectionBackdrop";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { FaqList } from "../components/about/FaqList";
import { TestimonialsSection } from "../components/about/TestimonialsSection";
import { AchievementTiers } from "../components/achievements/AchievementTiers";
import { EventsCalendar } from "../components/events/EventsCalendar";
import { HomeHero } from "../components/home/HomeHero";
import { HomePortal } from "../components/home/HomePortal";
import { HomePreview } from "../components/home/HomePreview";
import { HomeScrollDots } from "../components/home/HomeScrollDots";
import { MemberTree } from "../components/members/MemberTree";
import { SponsorsSection } from "../components/sponsors/SponsorsSection";

export function HomePage() {
  const { data, loading, error, retry } = useAsyncData(async () => {
    const [
      homeContent,
      siteImages,
      dojos,
      events,
      gallery,
      recognitions,
      medalWinners,
      achievementTierData,
      latestNews,
      upcomingEvents,
    ] = await Promise.all([
      getHomeContent(),
      getSiteImages(),
      getDojos(),
      getEvents(),
      getGalleryAlbums(),
      getRecognitions(),
      getMedalWinners(),
      getAchievementTiers(),
      getNewsSorted(homeDisplaySettings.newsCount),
      getUpcomingEvents(homeDisplaySettings.eventsCount),
    ]);
    return {
      homeContent,
      siteImages,
      dojos,
      events,
      gallery,
      recognitions,
      medalWinners,
      achievementTierData,
      latestNews,
      upcomingEvents,
    };
  });

  if (loading || error || !data) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  const {
    homeContent: { hero, stats, portals, sections },
    siteImages,
    dojos,
    events,
    gallery,
    recognitions,
    medalWinners,
    achievementTierData,
    latestNews,
    upcomingEvents,
  } = data;

  return (
    <>
      <HomeScrollDots />

      {/* Home-only Sponsors section at the top */}
      <SponsorsSection />

      <HomeHero
        hero={hero}
        stats={stats}
        heroImageSrc={siteImages.sanda}
        lightHeroSrc={siteImages.lightSandaHero}
        dojoCount={dojos.length}
        medalCount={medalWinners.length}
        eventCount={events.length}
      />

      <HomePortal
        id="home-wushu"
        to="wushu"
        eyebrow={portals.wushu.eyebrow}
        title={portals.wushu.title}
        text={portals.wushu.text}
        ctaLabel={portals.wushu.ctaLabel}
        image={siteImages.taolu}
        lightImage={siteImages.lightEnso}
      />

      <HomePortal
        id="home-about"
        to="about"
        eyebrow={portals.about.eyebrow}
        title={portals.about.title}
        text={portals.about.text}
        ctaLabel={portals.about.ctaLabel}
        image={siteImages.dojo}
        lightImage={siteImages.lightWave}
      />

      {/* Association Members Tree placed in the middle of Home */}
      <section id="home-members" className="home-block backdrop-section">
        <SectionBackdrop src={siteImages.traditional} lightSrc={siteImages.lightWave} />
        <div className="wrap">
          <MemberTree heading={sections.members} />
          <div className="center-cta">
            <ActionLink to="members">{sections.members.ctaLabel}</ActionLink>
          </div>
        </div>
      </section>

      <HomePreview
        id="home-news"
        group="news"
        eyebrow={sections.news.eyebrow}
        title={sections.news.title}
        subtitle={sections.news.subtitle}
        items={latestNews}
        image={siteImages.judges}
        lightImage={siteImages.lightHero}
      />

      <HomePreview
        id="home-events"
        group="events"
        eyebrow={sections.events.eyebrow}
        title={sections.events.title}
        subtitle={sections.events.subtitle}
        items={upcomingEvents}
        image={siteImages.camp}
        lightImage={siteImages.lightWave}
        afterCards={
          <div className="calendar-section-wrap">
            <EventsCalendar events={events} />
          </div>
        }
      />

      <HomePreview
        id="home-gallery"
        group="gallery"
        eyebrow={sections.gallery.eyebrow}
        title={sections.gallery.title}
        subtitle={sections.gallery.subtitle}
        items={gallery.slice(0, Math.max(0, homeDisplaySettings.galleryCount))}
        image={siteImages.taolu}
        lightImage={siteImages.lightEnso}
      />

      <HomePreview
        id="home-dojos"
        group="dojos"
        eyebrow={sections.dojos.eyebrow}
        title={sections.dojos.title}
        subtitle={sections.dojos.subtitle}
        items={dojos}
        image={siteImages.dojo}
        lightImage={siteImages.lightWave}
      />

      {achievementTierData.some((item) => item.gold + item.silver + item.bronze > 0) && (
        <section id="home-achievements" className="home-block backdrop-section">
          <SectionBackdrop src={siteImages.arena} lightSrc={siteImages.lightHero} />
          <div className="wrap">
            <AchievementTiers heading={sections.achievements} />
            <div className="center-cta">
              <ActionLink to="achievements">{sections.achievements.ctaLabel}</ActionLink>
            </div>
          </div>
        </section>
      )}

      <section id="home-recognitions" className="home-block backdrop-section">
        <SectionBackdrop src={siteImages.judges} lightSrc={siteImages.lightEnso} />
        <div className="wrap">
          <div className="center-heading">
            <p className="section-label">{sections.recognitions.eyebrow}</p>
            <h2>{sections.recognitions.title}</h2>
            <p>{sections.recognitions.subtitle}</p>
          </div>
          <Cards group="recognitions" items={recognitions} />
          <div className="center-cta">
            <ActionLink to="recognitions">{sections.recognitions.ctaLabel}</ActionLink>
          </div>
        </div>
      </section>

      <section id="home-testimonials" className="home-block backdrop-section">
        <SectionBackdrop src={siteImages.training} lightSrc={siteImages.lightWave} />
        <div className="wrap">
          <TestimonialsSection heading={sections.testimonials} />
          <div className="center-cta">
            <ActionLink to="testimonials">{sections.testimonials.ctaLabel}</ActionLink>
          </div>
        </div>
      </section>

      <section id="home-faqs" className="home-block backdrop-section">
        <SectionBackdrop src={siteImages.dojo} lightSrc={siteImages.lightWave} />
        <div className="wrap">
          <div className="center-heading">
            <p className="section-label">{sections.faqs.eyebrow}</p>
            <h2>{sections.faqs.title}</h2>
            <p>{sections.faqs.subtitle}</p>
          </div>
          <div className="narrow-container">
            <FaqList />
          </div>
          <div className="center-cta">
            <ActionLink to="faqs">{sections.faqs.ctaLabel}</ActionLink>
          </div>
        </div>
      </section>

      <ScenicBand
        id="home-contact"
        image={siteImages.taolu}
        lightImage={siteImages.lightEnso}
        eyebrow={sections.contact.eyebrow}
        title={sections.contact.title}
      >
        <p>{sections.contact.subtitle}</p>
        <div className="center-cta">
          <ActionLink to="contact">{sections.contact.ctaLabel}</ActionLink>
        </div>
      </ScenicBand>
    </>
  );
}
