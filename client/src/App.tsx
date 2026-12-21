import { lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { HomePage } from "./modules/public/pages/HomePage";
import { PageLayout } from "./shared/components/layout/PageLayout";

const AboutPage = lazy(() =>
  import("./modules/public/pages/AboutPage").then((m) => ({ default: m.AboutPage })),
);
const AboutWushuPage = lazy(() =>
  import("./modules/public/pages/AboutWushuPage").then((m) => ({ default: m.AboutWushuPage })),
);
const NewsPage = lazy(() =>
  import("./modules/public/pages/NewsPage").then((m) => ({ default: m.NewsPage })),
);
const EventsPage = lazy(() =>
  import("./modules/public/pages/EventsPage").then((m) => ({ default: m.EventsPage })),
);
const GalleryPage = lazy(() =>
  import("./modules/public/pages/GalleryPage").then((m) => ({ default: m.GalleryPage })),
);
const AchievementsPage = lazy(() =>
  import("./modules/public/pages/AchievementsPage").then((m) => ({ default: m.AchievementsPage })),
);
const DojosPage = lazy(() =>
  import("./modules/public/pages/DojosPage").then((m) => ({ default: m.DojosPage })),
);
const MembersPage = lazy(() =>
  import("./modules/public/pages/MembersPage").then((m) => ({ default: m.MembersPage })),
);
const RecognitionsPage = lazy(() =>
  import("./modules/public/pages/RecognitionsPage").then((m) => ({ default: m.RecognitionsPage })),
);
const TestimonialsPage = lazy(() =>
  import("./modules/public/pages/TestimonialsPage").then((m) => ({ default: m.TestimonialsPage })),
);
const FaqsPage = lazy(() =>
  import("./modules/public/pages/FaqsPage").then((m) => ({ default: m.FaqsPage })),
);
const ContactPage = lazy(() =>
  import("./modules/public/pages/ContactPage").then((m) => ({ default: m.ContactPage })),
);
const PrivacyPage = lazy(() =>
  import("./modules/public/pages/PrivacyPage").then((m) => ({ default: m.PrivacyPage })),
);
const LoginPage = lazy(() =>
  import("./modules/admin/pages/LoginPage").then((m) => ({ default: m.LoginPage })),
);
const ResetPasswordPage = lazy(() =>
  import("./modules/admin/pages/ResetPasswordPage").then((m) => ({
    default: m.ResetPasswordPage,
  })),
);
const AdminDashboardPage = lazy(() =>
  import("./modules/admin/pages/AdminDashboardPage").then((m) => ({
    default: m.AdminDashboardPage,
  })),
);
const DetailPage = lazy(() =>
  import("./modules/public/pages/DetailPage").then((m) => ({ default: m.DetailPage })),
);
const NotFoundPage = lazy(() =>
  import("./modules/public/pages/NotFoundPage").then((m) => ({ default: m.NotFoundPage })),
);

export default function App() {
  return (
    <Routes>
      <Route element={<PageLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/home" element={<Navigate to="/" replace />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/wushu" element={<AboutWushuPage />} />
        <Route path="/news" element={<NewsPage />} />
        <Route path="/news/:id" element={<DetailPage group="news" />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/events/upcoming" element={<EventsPage view="upcoming" />} />
        <Route path="/events/past" element={<EventsPage view="past" />} />
        <Route path="/events/:id" element={<DetailPage group="events" />} />
        <Route path="/events/:id/sub/:subId" element={<DetailPage group="events" />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/gallery/photos" element={<GalleryPage view="photos" />} />
        <Route path="/gallery/videos" element={<GalleryPage view="videos" />} />
        <Route path="/gallery/albums" element={<GalleryPage view="albums" />} />
        <Route path="/gallery/:id" element={<DetailPage group="gallery" />} />
        <Route path="/achievements" element={<AchievementsPage />} />
        <Route path="/achievements/:id" element={<DetailPage group="achievements" />} />
        <Route path="/dojos" element={<DojosPage />} />
        <Route path="/dojos/:id" element={<DetailPage group="dojos" />} />
        <Route path="/members" element={<MembersPage />} />
        <Route path="/members/:id" element={<DetailPage group="members" />} />
        <Route path="/recognitions" element={<RecognitionsPage />} />
        <Route path="/recognitions/:id" element={<DetailPage group="recognitions" />} />
        <Route path="/testimonials" element={<TestimonialsPage />} />
        <Route path="/faqs" element={<FaqsPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage mode="reset" />} />
        <Route path="/activate-account" element={<ResetPasswordPage mode="activate" />} />
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
