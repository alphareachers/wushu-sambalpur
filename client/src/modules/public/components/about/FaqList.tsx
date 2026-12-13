import { contentService } from "../../../../services/contentService";

export function FaqList() {
  const { faqs } = contentService.getAboutContent();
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
