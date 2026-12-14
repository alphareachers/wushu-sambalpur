import { getAboutPageContent, getFaqs } from "../../../../services/siteContentService";
import { ActionLink } from "../../../../shared/components/ui/ActionLink";
import { AsyncStatus } from "../../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../../shared/hooks/useAsyncData";

export function FaqList() {
  const { data, loading, error, retry } = useAsyncData(() =>
    Promise.all([getFaqs(), getAboutPageContent()]),
  );
  if (loading || error || !data) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  const [faqs, pageContent] = data;
  const { cta } = pageContent.faqs;

  return (
    <div className="faq-list">
      {faqs.map((faq) => (
        <details className="accordion faq-item" key={faq.id}>
          <summary>
            {faq.question}
            <span aria-hidden="true" />
          </summary>
          <p>{faq.answer}</p>
        </details>
      ))}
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
