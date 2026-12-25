import { getAboutPageContent, getFaqs } from "../../../../services/siteContentService";
import { ActionLink } from "../../../../shared/components/ui/ActionLink";
import { AsyncStatus } from "../../../../shared/components/ui/AsyncStatus";
import { useViewMore, ViewMoreButton } from "../../../../shared/components/ui/ViewMoreControl";
import { useAsyncData } from "../../../../shared/hooks/useAsyncData";

export function FaqList() {
  const { data, loading, error, retry } = useAsyncData(() =>
    Promise.all([getFaqs(), getAboutPageContent()]),
  );
  const faqs = data?.[0] ?? [];
  const { visible, remaining, hasMore, expanded, toggle } = useViewMore(faqs);

  if (loading || error || !data) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  const pageContent = data[1];
  const { cta } = pageContent.faqs;

  return (
    <div className="faq-list">
      {visible.map((faq) => (
        <details className="accordion faq-item" key={faq.id}>
          <summary>
            {faq.question}
            <span aria-hidden="true" />
          </summary>
          <p>{faq.answer}</p>
        </details>
      ))}
      <ViewMoreButton
        hasMore={hasMore}
        expanded={expanded}
        remaining={remaining}
        onToggle={toggle}
      />
      <div className="faq-enquiry-cta">
        <div className="faq-enquiry-copy">
          <p className="section-label">{cta.eyebrow}</p>
          <h3>{cta.title}</h3>
          <p>{cta.subtitle}</p>
        </div>
        <ActionLink to="contact#enquiry-form">{cta.ctaLabel}</ActionLink>
      </div>
    </div>
  );
}
