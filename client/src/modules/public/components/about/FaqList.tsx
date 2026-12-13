import { getFaqs } from "../../../../services/siteContentService";
import { AsyncStatus } from "../../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../../shared/hooks/useAsyncData";

export function FaqList() {
  const { data: faqs, loading, error, retry } = useAsyncData(getFaqs);
  if (loading || error || !faqs) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }
  return (
    <div className="faq-list">
      {faqs.map(([question, answer]) => (
        <details className="accordion faq-item" key={question}>
          <summary>
            {question}
            <span aria-hidden="true" />
          </summary>
          <p>{answer}</p>
        </details>
      ))}
    </div>
  );
}
