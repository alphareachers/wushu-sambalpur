import { useState } from "react";
import type { FormEvent } from "react";
import { enquiryLimits } from "../../../../config/siteSettings";
import { submitEnquiry } from "../../../../services/enquiryService";
import { getEnquiryTopics } from "../../../../services/siteContentService";
import { AsyncStatus } from "../../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../../shared/hooks/useAsyncData";

export function EnquiryForm() {
  const { data: topics, loading, error: topicsError, retry } = useAsyncData(getEnquiryTopics);
  const [senderName, setSenderName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedTopic, setSelectedTopic] = useState("");
  const [dojoDetails, setDojoDetails] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState("");

  if (loading || topicsError || !topics) {
    return <AsyncStatus loading={loading} error={topicsError} onRetry={retry} />;
  }

  const activeTopic = selectedTopic || topics[0]?.label || "";
  const isDojoFeature = topics.some((t) => t.label === activeTopic && t.isDojoFeature);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const result = await submitEnquiry({
        senderName,
        email,
        phone,
        topic: activeTopic,
        dojoDetails,
        message,
      });

      if (!result.ok) {
        setError(result.message);
        setSubmitted("");
        return;
      }

      setError("");
      setSubmitted(result.message);
      setSenderName("");
      setEmail("");
      setPhone("");
      setDojoDetails("");
      setMessage("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="contact-form" onSubmit={handleSubmit} noValidate>
      <div>
        <label htmlFor="enquiry-name">Full Name *</label>
        <input
          id="enquiry-name"
          type="text"
          maxLength={enquiryLimits.maxNameLength}
          value={senderName}
          onChange={(e) => setSenderName(e.target.value)}
          placeholder="e.g. Subham Mohanty"
          required
        />
      </div>
      <div>
        <label htmlFor="enquiry-phone">Phone *</label>
        <input
          id="enquiry-phone"
          type="tel"
          maxLength={enquiryLimits.maxPhoneLength}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="e.g. +91 98765 43210"
          required
        />
      </div>
      <div>
        <label htmlFor="enquiry-email">Email</label>
        <input
          id="enquiry-email"
          type="email"
          maxLength={enquiryLimits.maxEmailLength}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="e.g. email@example.com"
        />
      </div>
      <div>
        <label htmlFor="enquiry-topic">Topic *</label>
        <select
          id="enquiry-topic"
          value={activeTopic}
          onChange={(e) => setSelectedTopic(e.target.value)}
        >
          {topics.map((item) => (
            <option key={item.id} value={item.label}>
              {item.label}
            </option>
          ))}
        </select>
        {isDojoFeature && (
          <p className="form-hint">
            Want your Sambalpur training hall listed under <strong>Explore Dojos</strong>? Include
            your dojo name, locality, head instructor, and class timings below.
          </p>
        )}
      </div>
      {isDojoFeature && (
        <div>
          <label htmlFor="enquiry-dojo">Dojo Name &amp; Locality</label>
          <input
            id="enquiry-dojo"
            type="text"
            maxLength={enquiryLimits.maxDojoLength}
            value={dojoDetails}
            onChange={(e) => setDojoDetails(e.target.value)}
            placeholder="e.g. Hirakud Wushu Centre, Hirakud"
          />
        </div>
      )}
      <div>
        <label htmlFor="enquiry-message">Message *</label>
        <textarea
          id="enquiry-message"
          rows={4}
          maxLength={enquiryLimits.maxMessageLength}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={
            isDojoFeature
              ? "Share your training disciplines (Taolu/Sanda), camp schedule, coach details, and contact number…"
              : "Write your question or enquiry here…"
          }
          required
        />
      </div>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {submitted && <output className="block form-feedback">{submitted}</output>}
      <button className="btn primary" type="submit" disabled={submitting}>
        {submitting ? "Sending…" : "Send Enquiry"} <span aria-hidden="true">→</span>
      </button>
    </form>
  );
}
