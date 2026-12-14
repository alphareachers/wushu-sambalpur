import { useState } from "react";
import type { FormEvent } from "react";
import { enquiryLimits } from "../../../../config/siteSettings";
import { submitEnquiry } from "../../../../services/enquiryService";
import { getEnquiryTopics } from "../../../../services/siteContentService";
import { AsyncStatus } from "../../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../../shared/hooks/useAsyncData";
import {
  sanitizePhoneInput,
  validateEnquiryFields,
  type EnquiryFieldName,
} from "../../../../shared/utils/security";

export function EnquiryForm() {
  const { data: topics, loading, error: topicsError, retry } = useAsyncData(getEnquiryTopics);
  const [senderName, setSenderName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedTopic, setSelectedTopic] = useState("");
  const [dojoDetails, setDojoDetails] = useState("");
  const [message, setMessage] = useState("");
  const [touched, setTouched] = useState<Partial<Record<EnquiryFieldName, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState("");

  if (loading || topicsError || !topics) {
    return <AsyncStatus loading={loading} error={topicsError} onRetry={retry} />;
  }

  const activeTopic = selectedTopic || topics[0]?.label || "";
  const isDojoFeature = topics.some((t) => t.label === activeTopic && t.isDojoFeature);
  const payload = { senderName, email, phone, topic: activeTopic, dojoDetails, message };
  const fieldErrors = validateEnquiryFields(payload);

  const markTouched = (field: EnquiryFieldName) =>
    setTouched((prev) => ({ ...prev, [field]: true }));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setTouched({
      senderName: true,
      phone: true,
      email: true,
      dojoDetails: true,
      message: true,
    });
    setSubmitting(true);
    try {
      const result = await submitEnquiry(payload);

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
      setTouched({});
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
          onBlur={() => markTouched("senderName")}
          aria-invalid={Boolean(touched.senderName && fieldErrors.senderName)}
          aria-describedby={touched.senderName && fieldErrors.senderName ? "err-name" : undefined}
          placeholder="e.g. Subham Mohanty"
          required
        />
        {touched.senderName && fieldErrors.senderName && (
          <p id="err-name" className="form-error form-field-error">
            {fieldErrors.senderName}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="enquiry-phone">Phone *</label>
        <input
          id="enquiry-phone"
          type="tel"
          inputMode="tel"
          maxLength={enquiryLimits.maxPhoneLength}
          value={phone}
          onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))}
          onBlur={() => markTouched("phone")}
          aria-invalid={Boolean(touched.phone && fieldErrors.phone)}
          aria-describedby={
            touched.phone && fieldErrors.phone ? "err-phone hint-phone" : "hint-phone"
          }
          placeholder="e.g. +91 98765 43210"
          required
        />
        <p id="hint-phone" className="form-hint">
          {enquiryLimits.minPhoneDigits}–{enquiryLimits.maxPhoneDigits} digits only (digits, spaces,
          +, -, parentheses).
        </p>
        {touched.phone && fieldErrors.phone && (
          <p id="err-phone" className="form-error form-field-error">
            {fieldErrors.phone}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="enquiry-email">Email</label>
        <input
          id="enquiry-email"
          type="email"
          maxLength={enquiryLimits.maxEmailLength}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={() => markTouched("email")}
          aria-invalid={Boolean(touched.email && fieldErrors.email)}
          aria-describedby={touched.email && fieldErrors.email ? "err-email" : undefined}
          placeholder="e.g. email@example.com"
        />
        {touched.email && fieldErrors.email && (
          <p id="err-email" className="form-error form-field-error">
            {fieldErrors.email}
          </p>
        )}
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
            Want your local training hall listed under <strong>Explore Dojos</strong>? Include your
            dojo name, locality, head instructor, and class timings below.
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
            onBlur={() => markTouched("dojoDetails")}
            placeholder="e.g. Hirakud Wushu Centre, Hirakud"
          />
          {touched.dojoDetails && fieldErrors.dojoDetails && (
            <p className="form-error form-field-error">{fieldErrors.dojoDetails}</p>
          )}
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
          onBlur={() => markTouched("message")}
          aria-invalid={Boolean(touched.message && fieldErrors.message)}
          aria-describedby={
            touched.message && fieldErrors.message ? "err-message hint-message" : "hint-message"
          }
          placeholder={
            isDojoFeature
              ? "Share your training disciplines (Taolu/Sanda), camp schedule, coach details, and contact number…"
              : "Write your question or enquiry here…"
          }
          required
        />
        <p id="hint-message" className="form-hint">
          {message.trim().length} / {enquiryLimits.maxMessageLength} characters (minimum{" "}
          {enquiryLimits.minMessageLength}).
        </p>
        {touched.message && fieldErrors.message && (
          <p id="err-message" className="form-error form-field-error">
            {fieldErrors.message}
          </p>
        )}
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
