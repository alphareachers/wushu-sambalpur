import { describe, expect, it } from "vitest";
import {
  getAchievementHighlight,
  getAchievements,
  getAchievementTiers,
  getMedalWinners,
} from "../services/achievementsService";
import { getDojoById, getDojos } from "../services/dojosService";
import { getEventById, getEvents, getUpcomingEvents } from "../services/eventsService";
import { getGalleryAlbumById, getGalleryAlbums } from "../services/galleryService";
import {
  getImageUrl,
  getPageMedia,
  getSiteImages,
  resolveRecordMedia,
} from "../services/mediaService";
import { getMemberById, getMembers } from "../services/membersService";
import { getNews, getNewsById, getNewsSorted } from "../services/newsService";
import { getRecognitionById, getRecognitions } from "../services/recognitionsService";
import {
  getAboutContent,
  getAboutPageContent,
  getEnquiryTopics,
  getEntryById,
  getFaqs,
  getHomeContent,
  getPublicSiteSettings,
  getSiteContact,
  getSponsors,
  getWushuContent,
  isSponsorVisibleOnPage,
} from "../services/siteContentService";
import { getTestimonials } from "../services/testimonialsService";

describe("async content services", () => {
  it("loads news asynchronously and sorts descending by date", async () => {
    const allNews = await getNews();
    expect(allNews.length).toBeGreaterThan(0);

    const sorted = await getNewsSorted();
    expect(sorted.length).toBe(allNews.length);
    for (let i = 1; i < sorted.length; i += 1) {
      expect(sorted[i - 1].date >= sorted[i].date).toBe(true);
    }

    const limited = await getNewsSorted(2);
    expect(limited.length).toBe(Math.min(2, allNews.length));

    const first = await getNewsById(allNews[0].id);
    expect(first?.id).toBe(allNews[0].id);
    expect(await getNewsById("non-existent-id")).toBeUndefined();
  });

  it("loads events, gallery, dojos, members, and recognitions asynchronously", async () => {
    const [events, upcoming, gallery, dojos, members, recognitions] = await Promise.all([
      getEvents(),
      getUpcomingEvents(2),
      getGalleryAlbums(),
      getDojos(),
      getMembers(),
      getRecognitions(),
    ]);

    expect(events.length).toBeGreaterThan(0);
    expect(upcoming.every((item) => item.status === "upcoming")).toBe(true);
    expect(upcoming.length).toBeLessThanOrEqual(2);
    expect(gallery.length).toBeGreaterThan(0);
    expect(gallery.some((album) => album.type === "photos")).toBe(true);
    expect(
      gallery.every((album) => album.media.every((m) => !m.src.includes("mdn.mozilla.net"))),
    ).toBe(true);
    expect(dojos.length).toBeGreaterThan(0);
    expect(members.length).toBeGreaterThan(0);
    expect(recognitions.length).toBeGreaterThan(0);

    expect((await getEventById(events[0].id))?.id).toBe(events[0].id);
    expect((await getGalleryAlbumById(gallery[0].id))?.id).toBe(gallery[0].id);
    expect((await getDojoById(dojos[0].id))?.id).toBe(dojos[0].id);
    expect((await getMemberById(members[0].id))?.id).toBe(members[0].id);
    expect((await getRecognitionById(recognitions[0].id))?.id).toBe(recognitions[0].id);
  });

  it("loads achievements, testimonials, site content, and entry lookups", async () => {
    const [achievements, winners, tiers, highlight, testimonials, about, faqs, wushu] =
      await Promise.all([
        getAchievements(),
        getMedalWinners(),
        getAchievementTiers(),
        getAchievementHighlight(),
        getTestimonials(),
        getAboutContent(),
        getFaqs(),
        getWushuContent(),
      ]);

    expect(achievements.length).toBe(winners.length);
    expect(tiers.length).toBeGreaterThan(0);
    expect(highlight.headline).toBeTruthy();
    expect(testimonials.length).toBeGreaterThan(0);
    expect(about.pillars.length).toBeGreaterThan(0);
    expect(faqs.length).toBeGreaterThan(0);
    expect(wushu.disciplines.length).toBe(4);

    const lookedUp = await getEntryById("news", (await getNews())[0].id);
    expect(lookedUp?.id).toBe((await getNews())[0].id);
    expect(await getEntryById("unknown-group" as never, "any-id")).toBeUndefined();
    expect(await getEntryById("news", undefined)).toBeUndefined();
  });

  it("loads site images and page banner media asynchronously", async () => {
    expect(getImageUrl("hero/sanda.webp")).toBe("/images/hero/sanda.webp");
    expect(getImageUrl("https://cdn.example.com/photo.webp")).toBe(
      "https://cdn.example.com/photo.webp",
    );

    const images = await getSiteImages();
    expect(images.sanda).toBe("/images/hero/sanda.webp");
    expect(images.dojo).toBe("/images/sections/dojo.webp");

    const newsMedia = await getPageMedia("news");
    expect(newsMedia.banner).toBe(images.arena);
    expect(newsMedia.subtitle).toBeTruthy();

    const fallbackMedia = await getPageMedia("unknown-page");
    expect(fallbackMedia.banner).toBe(images.dojo);
  });

  it("loads home, about page, sponsors, site contact, and enquiry topics with ids", async () => {
    const [home, aboutPages, sponsors, contact, topics] = await Promise.all([
      getHomeContent(),
      getAboutPageContent(),
      getSponsors(),
      getSiteContact(),
      getEnquiryTopics(),
    ]);

    expect(home.id).toBeTruthy();
    expect(home.hero.headlineLead).toBeTruthy();
    expect(aboutPages.id).toBeTruthy();
    expect(aboutPages.about.banner.title).toBeTruthy();
    expect(aboutPages.faqs.cta.title).toBeTruthy();
    expect(aboutPages.faqs.cta.ctaLabel).toBeTruthy();
    expect(sponsors.id).toBeTruthy();
    expect(sponsors.hideLabel).toBeTruthy();
    expect(sponsors.showLabel).toBeTruthy();
    expect(contact.id).toBeTruthy();
    expect(contact.email).toContain("@");
    expect(topics.length).toBeGreaterThan(0);
    expect(topics.every((topic) => topic.id.length > 0)).toBe(true);
  });

  it("evaluates admin-controlled per-page sponsor bar visibility cleanly", async () => {
    const publicSettings = await getPublicSiteSettings();
    expect(publicSettings.sponsorBarEnabled).toBe(true);
    expect(publicSettings.sponsorPages).toContain("home");

    expect(
      isSponsorVisibleOnPage(
        { sponsorBarEnabled: true, sponsorPages: ["events", "gallery"] },
        "events",
      ),
    ).toBe(true);
    expect(
      isSponsorVisibleOnPage(
        { sponsorBarEnabled: true, sponsorPages: ["events", "gallery"] },
        "home",
      ),
    ).toBe(false);
    expect(
      isSponsorVisibleOnPage(
        { sponsorBarEnabled: false, sponsorPages: ["home", "events"] },
        "home",
      ),
    ).toBe(false);
  });

  it("resolves optional video media URLs alongside cover images on records", () => {
    const resolved = resolveRecordMedia({
      image: { src: "sections/arena.webp", alt: "Arena", kind: "photo" },
      video: {
        src: "https://res.cloudinary.com/demo/video/upload/v1/highlight.mp4",
        alt: "Highlight clip",
        kind: "video",
      },
    });
    expect(resolved.image?.src).toBe("/images/sections/arena.webp");
    expect(resolved.video?.src).toBe(
      "https://res.cloudinary.com/demo/video/upload/v1/highlight.mp4",
    );
  });
});
