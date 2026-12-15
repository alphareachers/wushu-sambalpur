import { useState } from "react";
import type { FormEvent } from "react";
import { enquiryLimits } from "../../../../config/siteSettings";
import { submitEnquiry } from "../../../../services/enquiryService";
import { getEnquiryTopics } from "../../../../services/siteContentService";
import { AsyncStatus } from "../../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../../shared/hooks/useAsyncData";
import {
  sanitizeIndianPhoneDigits,
  validateEnquiryFields,
  type EnquiryFieldName,
} from "../../../../shared/utils/security";

export function EnquiryForm() {
  const { data: topics, loading, error: topicsError, retry } = useAsyncData(getEnquiryTopics);
  const [senderName, setSenderName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneDigits, setPhoneDigits] = useState("");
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
  const fullPhone = phoneDigits ? `${enquiryLimits.phoneCountryCode} ${phoneDigits}` : "";
  const payload = {
    senderName,
    email,
    phone: fullPhone,
    topic: activeTopic,
    dojoDetails,
    message,
  };
  const fieldErrors = validateEnquiryFields(payload);

  const showPhoneStatus = Boolean(touched.phone || phoneDigits.length > 0);
  const showEmailStatus = Boolean(touched.email || email.trim().length > 0);
  const isPhoneValid = Boolean(
    phoneDigits.length === enquiryLimits.phoneDigitsLength && !fieldErrors.phone,
  );
  const isEmailValid = Boolean(email.trim().length > 0 && !fieldErrors.email);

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
      setPhoneDigits("");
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
          onChange={(e) => {
            setSenderName(e.target.value);
            markTouched("senderName");
          }}
          onBlur={() => markTouched("senderName")}
          className={touched.senderName && fieldErrors.senderName ? "is-invalid" : undefined}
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
        <label htmlFor="enquiry-phone">Phone ({enquiryLimits.phoneDigitsLength} digits) *</label>
        <div
          className={`phone-input-group${
            showPhoneStatus && fieldErrors.phone ? " is-invalid" : isPhoneValid ? " is-valid" : ""
          }`}
        >
          <span className="phone-prefix" aria-hidden="true">
            {enquiryLimits.phoneCountryCode}
          </span>
          <input
            id="enquiry-phone"
            type="tel"
            inputMode="numeric"
            maxLength={enquiryLimits.phoneDigitsLength}
            value={phoneDigits}
            onChange={(e) => {
              setPhoneDigits(sanitizeIndianPhoneDigits(e.target.value));
              markTouched("phone");
            }}
            onBlur={() => markTouched("phone")}
            aria-invalid={Boolean(showPhoneStatus && fieldErrors.phone)}
            aria-describedby={
              showPhoneStatus && fieldErrors.phone ? "err-phone hint-phone" : "hint-phone"
            }
            placeholder="9876543210"
            required
          />
        </div>
        <p id="hint-phone" className="form-hint">
          {enquiryLimits.phoneCountryCode} is pre-filled for India — enter{" "}
          {enquiryLimits.phoneDigitsLength} digits only ({phoneDigits.length}/
          {enquiryLimits.phoneDigitsLength}).
        </p>
        {showPhoneStatus && fieldErrors.phone && (
          <output id="err-phone" className="block form-error form-field-error">
            {fieldErrors.phone}
          </output>
        )}
        {isPhoneValid && (
          <output className="block form-valid form-field-error">
            ✓ Valid {enquiryLimits.phoneDigitsLength}-digit mobile number ({fullPhone})
          </output>
        )}
      </div>

      <div>
        <label htmlFor="enquiry-email">Email</label>
        <input
          id="enquiry-email"
          type="email"
          maxLength={enquiryLimits.maxEmailLength}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            markTouched("email");
          }}
          onBlur={() => markTouched("email")}
          className={
            showEmailStatus && fieldErrors.email
              ? "is-invalid"
              : isEmailValid
                ? "is-valid"
                : undefined
          }
          aria-invalid={Boolean(showEmailStatus && fieldErrors.email)}
          aria-describedby={showEmailStatus && fieldErrors.email ? "err-email" : undefined}
          placeholder="e.g. email@example.com"
        />
        {showEmailStatus && fieldErrors.email && (
          <output id="err-email" className="block form-error form-field-error">
            {fieldErrors.email}
          </output>
        )}
        {isEmailValid && (
          <output className="block form-valid form-field-error">✓ Valid email address</output>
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
            onChange={(e) => {
              setDojoDetails(e.target.value);
              markTouched("dojoDetails");
            }}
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
          onChange={(e) => {
            setMessage(e.target.value);
            markTouched("message");
          }}
          onBlur={() => markTouched("message")}
          className={touched.message && fieldErrors.message ? "is-invalid" : undefined}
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
