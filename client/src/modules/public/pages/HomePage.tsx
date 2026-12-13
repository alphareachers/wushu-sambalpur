import { useState } from "react";
import { homeDisplaySettings } from "../../../config/siteSettings";
import { getAchievementTiers, getMedalWinners } from "../../../services/achievementsService";
import { getDojos } from "../../../services/dojosService";
import { getEvents, getUpcomingEvents } from "../../../services/eventsService";
import { getGalleryAlbums } from "../../../services/galleryService";
import { getSiteImages } from "../../../services/mediaService";
import { getNewsSorted } from "../../../services/newsService";
import { getRecognitions } from "../../../services/recognitionsService";
import { Cards } from "../../../shared/components/cards/Cards";
import { ActionLink } from "../../../shared/components/ui/ActionLink";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { ScenicBand } from "../../../shared/components/ui/ScenicBand";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { FaqList } from "../components/about/FaqList";
import { TestimonialsSection } from "../components/about/TestimonialsSection";
import { AchievementTiers } from "../components/achievements/AchievementTiers";
import { EventsCalendar } from "../components/events/EventsCalendar";
import { HomePortal } from "../components/home/HomePortal";
import { HomePreview } from "../components/home/HomePreview";
import { HomeScrollDots } from "../components/home/HomeScrollDots";
import { MemberTree } from "../components/members/MemberTree";
import { SponsorsSection } from "../components/sponsors/SponsorsSection";

export function HomePage() {
  const [heroUnavailable, setHeroUnavailable] = useState(false);
  const { data, loading, error, retry } = useAsyncData(async () => {
    const [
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

      <section id="home-hero" className="hero">
        {heroUnavailable ? (
          <div className="empty-hero-pattern" aria-hidden="true" />
        ) : (
          <img
            className="hero-image"
            src={siteImages.sanda}
            alt="Two Wushu Sanda fighters competing in red and blue protective gear"
            fetchPriority="high"
            onError={() => setHeroUnavailable(true)}
          />
        )}
        <div className="hero-shade" aria-hidden="true" />
        <div className="wrap hero-content">
          <div className="hero-glass-box">
            <p className="hero-kicker">DISTRICT ASSOCIATION, SAMBALPUR, ODISHA</p>
            <h1 className="populated-headline">
              Fierce in Combat. <em>Unstoppable on the Podium.</em>
            </h1>
            <p className="hero-lead">
              Where Sambalpur grit meets razor-sharp Taolu forms and fearless Sanda combat, forging
              fighters built for state and national glory.
            </p>
            <div className="hero-actions">
              <ActionLink to="wushu">About Wushu</ActionLink>
              <ActionLink to="about" secondary>
                About Our Association
              </ActionLink>
            </div>
          </div>
        </div>
      </section>

      <div className="impact-strip">
        <dl className="wrap stat-grid">
          {[
            [homeDisplaySettings.registeredAthletesStat, "Registered Athletes"],
            [`${dojos.length}`, "Affiliated Dojos"],
            [`${medalWinners.length}`, "National & State Medals"],
            [`${events.length}`, "Annual Camps & Meets"],
          ].map(([value, label]) => (
            <div key={label}>
              <dd>{value}</dd>
              <dt>{label}</dt>
            </div>
          ))}
        </dl>
      </div>

      <HomePortal
        id="home-wushu"
        to="wushu"
        eyebrow="The Sport"
        title="About Wushu"
        text="Explore Taolu forms, Sanda combat, Traditional Kung Fu, Group Wushu, and India & Odisha’s rise."
        image={siteImages.taolu}
      />

      <HomePortal
        id="home-about"
        to="about"
        eyebrow="Who We Are"
        title="About Our Association"
        text="A district platform built for the podium: our timeline, vision, mission, values, and athlete pathway."
        image={siteImages.dojo}
      />

      {/* Association Members Tree placed in the middle of Home */}
      <section
        id="home-members"
        className="home-block backdrop-section"
        style={{ backgroundImage: `url(${siteImages.traditional})` }}
      >
        <div className="wrap">
          <MemberTree />
          <div className="center-cta">
            <ActionLink to="members">Meet the Association Team</ActionLink>
          </div>
        </div>
      </section>

      <HomePreview
        id="home-news"
        group="news"
        eyebrow="Latest Updates"
        title="News"
        subtitle="Pulse of the mat. Click any headline below to read the full announcement."
        items={latestNews}
        image={siteImages.judges}
      />

      <HomePreview
        id="home-events"
        group="events"
        eyebrow="Schedule &amp; Trials"
        title="Camps &amp; Events"
        subtitle="Upcoming conditioning camps, referee workshops, and tournaments across Sambalpur."
        items={upcomingEvents}
        image={siteImages.camp}
        afterCards={
          <div className="mt-7">
            <EventsCalendar events={events} />
          </div>
        }
      />

      <HomePreview
        id="home-gallery"
        group="gallery"
        eyebrow="Visual Chronicle"
        title="Gallery"
        subtitle="Highlights from district conditioning camps, officiating seminars, and podium finishes."
        items={gallery.slice(0, Math.max(0, homeDisplaySettings.galleryCount))}
        image={siteImages.taolu}
      />

      <HomePreview
        id="home-dojos"
        group="dojos"
        eyebrow="Training Centres"
        title="Explore Dojos"
        subtitle="Expand any dojo below to view coach, timings, and contact details."
        items={dojos}
        image={siteImages.dojo}
      />

      {achievementTierData.some((item) => item.gold + item.silver + item.bronze > 0) && (
        <section
          id="home-achievements"
          className="home-block backdrop-section"
          style={{ backgroundImage: `url(${siteImages.arena})` }}
        >
          <div className="wrap">
            <AchievementTiers />
            <div className="center-cta">
              <ActionLink to="achievements">Explore Full Medal Tally &amp; Winners</ActionLink>
            </div>
          </div>
        </section>
      )}

      <section
        id="home-recognitions"
        className="home-block backdrop-section"
        style={{ backgroundImage: `url(${siteImages.judges})` }}
      >
        <div className="wrap">
          <div className="center-heading">
            <p className="section-label">Affiliations</p>
            <h2>Recognitions</h2>
            <p>
              Connected to official state, national, and Olympic-affiliated Wushu governing bodies.
            </p>
          </div>
          <Cards group="recognitions" items={recognitions} />
          <div className="center-cta">
            <ActionLink to="recognitions">View All Recognitions</ActionLink>
          </div>
        </div>
      </section>

      <section
        id="home-testimonials"
        className="home-block backdrop-section"
        style={{ backgroundImage: `url(${siteImages.training})` }}
      >
        <div className="wrap">
          <TestimonialsSection />
          <div className="center-cta">
            <ActionLink to="testimonials">View All Testimonials</ActionLink>
          </div>
        </div>
      </section>

      <section
        id="home-faqs"
        className="home-block backdrop-section"
        style={{ backgroundImage: `url(${siteImages.dojo})` }}
      >
        <div className="wrap">
          <div className="center-heading">
            <p className="section-label">Common Questions</p>
            <h2>FAQs</h2>
            <p>
              Start informed and step onto the mat ready: answers for students, parents, and
              coaches.
            </p>
          </div>
          <div className="mx-auto max-w-[900px]">
            <FaqList />
          </div>
          <div className="center-cta">
            <ActionLink to="faqs">View All FAQs</ActionLink>
          </div>
        </div>
      </section>

      <ScenicBand
        id="home-contact"
        image={siteImages.taolu}
        eyebrow="Get in Touch"
        title="Contact Us"
      >
        <p className="mx-auto">
          Your Wushu journey begins here. Reach out for dojo admissions, conditioning camps, and
          championship trials.
        </p>
        <div className="center-cta">
          <ActionLink to="contact">Contact the Association</ActionLink>
        </div>
      </ScenicBand>
    </>
  );
}
