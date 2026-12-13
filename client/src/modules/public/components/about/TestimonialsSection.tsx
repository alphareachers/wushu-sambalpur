import { getTestimonials } from "../../../../services/testimonialsService";
import { AsyncStatus } from "../../../../shared/components/ui/AsyncStatus";
import { Icon } from "../../../../shared/components/ui/Icon";
import { useAsyncData } from "../../../../shared/hooks/useAsyncData";
import { gridCount } from "../../../../shared/utils/routing";

export function TestimonialsSection({ showHeading = true }: { showHeading?: boolean }) {
  const { data: testimonials, loading, error, retry } = useAsyncData(getTestimonials);
  if (loading || error || !testimonials) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }
  if (!testimonials.length) return null;
  return (
    <div className="testimonials-block">
      {showHeading && (
        <div className="center-heading">
          <p className="section-label">Voices from the Mat</p>
          <h2>Our Testimonials</h2>
          <p>
            Forged in sweat, spoken with pride. Stories from Sambalpur athletes, parents, and
            coaches.
          </p>
        </div>
      )}
      <div className="testimonials-grid" data-count={gridCount(testimonials.length)}>
        {testimonials.map((item) => (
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
    </div>
  );
}
