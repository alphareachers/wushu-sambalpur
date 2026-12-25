import { getHomeContent } from "../../../../services/siteContentService";
import { getTestimonials } from "../../../../services/testimonialsService";
import { AsyncStatus } from "../../../../shared/components/ui/AsyncStatus";
import { Icon } from "../../../../shared/components/ui/Icon";
import { useViewMore, ViewMoreButton } from "../../../../shared/components/ui/ViewMoreControl";
import { useAsyncData } from "../../../../shared/hooks/useAsyncData";
import { gridCount } from "../../../../shared/utils/routing";
import type { HomeSectionCopy } from "../../../../types";

export function TestimonialsSection({
  showHeading = true,
  heading,
}: {
  showHeading?: boolean;
  heading?: HomeSectionCopy;
}) {
  const { data, loading, error, retry } = useAsyncData(async () => {
    const [testimonials, homeData] = await Promise.all([
      getTestimonials(),
      heading ? Promise.resolve(undefined) : getHomeContent(),
    ]);
    return { testimonials, sectionHeading: heading ?? homeData?.sections.testimonials };
  }, [showHeading, !!heading]);

  const testimonials = data?.testimonials ?? [];
  const { visible, remaining, hasMore, expanded, toggle } = useViewMore(testimonials);

  if (loading || error || !data) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }
  const { sectionHeading } = data;
  if (!testimonials.length) return null;
  return (
    <div className="testimonials-block">
      {showHeading && sectionHeading && (
        <div className="center-heading">
          <p className="section-label">{sectionHeading.eyebrow}</p>
          <h2>{sectionHeading.title}</h2>
          <p>{sectionHeading.subtitle}</p>
        </div>
      )}
      <div className="testimonials-grid" data-count={gridCount(visible.length)}>
        {visible.map((item) => (
          <article className="glass-card testimonial-card" key={item.id}>
            <div className="testimonial-top">
              <span className="testimonial-quote-mark" aria-hidden="true">
                “
              </span>
              <span className="status-pill">{item.tag}</span>
            </div>
            <p className="testimonial-quote">{item.quote}</p>
            <div className="testimonial-author">
              <div className="testimonial-avatar" aria-hidden="true">
                <Icon kind="person" />
              </div>
              <div>
                <strong>{item.author}</strong>
                <small>{item.role}</small>
              </div>
            </div>
          </article>
        ))}
      </div>
      <ViewMoreButton
        hasMore={hasMore}
        expanded={expanded}
        remaining={remaining}
        onToggle={toggle}
      />
    </div>
  );
}
