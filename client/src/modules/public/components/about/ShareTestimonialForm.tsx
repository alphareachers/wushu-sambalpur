import { useState, type FormEvent } from "react";
import { submitTestimonial } from "../../../../services/testimonialsService";
import { PrivacyTermsModal } from "../../../../shared/components/modals/PrivacyTermsModal";
import { notify } from "../../../../shared/notifications/notify";
import {
  validateTestimonialFields,
  type TestimonialFieldName,
} from "../../../../shared/utils/security";

const TESTIMONIAL_CATEGORIES = ["Athlete", "Parent", "Coach", "Official", "Alumnus"] as const;

export function ShareTestimonialForm() {
  const [author, setAuthor] = useState("");
  const [role, setRole] = useState("");
  const [tag, setTag] = useState<string>(TESTIMONIAL_CATEGORIES[0]);
  const [quote, setQuote] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<TestimonialFieldName, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState("");

  const payload = { author, role, tag, quote, consentAccepted };
  const fieldErrors = validateTestimonialFields(payload);

  const markTouched = (field: TestimonialFieldName) =>
    setTouched((prev) => ({ ...prev, [field]: true }));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setTouched({
      author: true,
      role: true,
      tag: true,
      quote: true,
      consentAccepted: true,
    });
    setSubmitting(true);
    try {
      const hasClientErrors = Object.keys(fieldErrors).length > 0;
      const result = await submitTestimonial(payload);
      if (!result.ok) {
        setError(result.message);
        setSubmitted("");
        if (hasClientErrors) {
          notify.warning(result.message);
        } else {
          notify.error(result.message);
        }
        return;
      }

      setError("");
      setSubmitted(result.message);
      notify.success(
        result.message || "Thank you! Your testimonial has been submitted for approval.",
      );
      setAuthor("");
      setRole("");
      setTag(TESTIMONIAL_CATEGORIES[0]);
      setQuote("");
      setConsentAccepted(false);
      setTouched({});
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="share-testimonial"
      className="glass-panel testimonial-submit-panel"
      aria-labelledby="share-testimonial-heading"
    >
      <div className="testimonial-submit-head">
        <p className="section-label">Community Voices</p>
        <h3 id="share-testimonial-heading">Share Your Testimonial</h3>
        <p>
          Athletes, parents, and coaches can submit feedback below. Submissions appear here only
          after administrator approval.
        </p>
      </div>

      <form className="contact-form" onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor="testimonial-author">Full Name *</label>
          <input
            id="testimonial-author"
            type="text"
            maxLength={120}
            value={author}
            onChange={(e) => {
              setAuthor(e.target.value);
              markTouched("author");
            }}
            onBlur={() => markTouched("author")}
            className={touched.author && fieldErrors.author ? "is-invalid" : undefined}
            aria-invalid={Boolean(touched.author && fieldErrors.author)}
            aria-describedby={touched.author && fieldErrors.author ? "err-test-author" : undefined}
            placeholder="e.g. Ananya Nayak"
            required
          />
          {touched.author && fieldErrors.author && (
            <p id="err-test-author" className="form-error form-field-error">
              {fieldErrors.author}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="testimonial-role">Role / Dojo Affiliation *</label>
          <input
            id="testimonial-role"
            type="text"
            maxLength={140}
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              markTouched("role");
            }}
            onBlur={() => markTouched("role")}
            className={touched.role && fieldErrors.role ? "is-invalid" : undefined}
            aria-invalid={Boolean(touched.role && fieldErrors.role)}
            aria-describedby={touched.role && fieldErrors.role ? "err-test-role" : undefined}
            placeholder="e.g. Junior Taolu Athlete, Burla Dojo"
            required
          />
          {touched.role && fieldErrors.role && (
            <p id="err-test-role" className="form-error form-field-error">
              {fieldErrors.role}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="testimonial-category">Category *</label>
          <select
            id="testimonial-category"
            value={tag}
            onChange={(e) => {
              setTag(e.target.value);
              markTouched("tag");
            }}
          >
            {TESTIMONIAL_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="testimonial-quote">Your Testimonial *</label>
          <textarea
            id="testimonial-quote"
            rows={4}
            maxLength={800}
            value={quote}
            onChange={(e) => {
              setQuote(e.target.value);
              markTouched("quote");
            }}
            onBlur={() => markTouched("quote")}
            className={touched.quote && fieldErrors.quote ? "is-invalid" : undefined}
            aria-invalid={Boolean(touched.quote && fieldErrors.quote)}
            aria-describedby={touched.quote && fieldErrors.quote ? "err-test-quote" : undefined}
            placeholder="Share your experience training or participating with Sambalpur Wushu…"
            required
          />
          {touched.quote && fieldErrors.quote && (
            <p id="err-test-quote" className="form-error form-field-error">
              {fieldErrors.quote}
            </p>
          )}
        </div>

        <div className="consent-field">
          <label className="consent-check" htmlFor="testimonial-consent">
            <input
              id="testimonial-consent"
              type="checkbox"
              checked={consentAccepted}
              onChange={(e) => {
                setConsentAccepted(e.target.checked);
                markTouched("consentAccepted");
              }}
              aria-invalid={Boolean(touched.consentAccepted && fieldErrors.consentAccepted)}
              aria-describedby={
                touched.consentAccepted && fieldErrors.consentAccepted
                  ? "err-test-consent"
                  : undefined
              }
              required
            />
            <span>
              I consent to Sambalpur Wushu District Association reviewing and displaying my
              submitted name, role, and testimonial publicly upon approval, as described in the{" "}
              <button
                type="button"
                className="inline-terms-trigger"
                onClick={(e) => {
                  e.preventDefault();
                  setTermsOpen(true);
                }}
              >
                Privacy Policy
              </button>
              . *
            </span>
          </label>
          {touched.consentAccepted && fieldErrors.consentAccepted && (
            <p id="err-test-consent" className="form-error form-field-error">
              {fieldErrors.consentAccepted}
            </p>
          )}
        </div>

        <PrivacyTermsModal
          open={termsOpen}
          onClose={() => setTermsOpen(false)}
          onAgree={() => {
            setConsentAccepted(true);
            markTouched("consentAccepted");
          }}
        />

        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        {submitted && <output className="block form-feedback">{submitted}</output>}

        <button className="btn primary" type="submit" disabled={submitting}>
          {submitting ? "Submitting…" : "Submit for Approval"} <span aria-hidden="true">→</span>
        </button>
      </form>
    </section>
  );
}
