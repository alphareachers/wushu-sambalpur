import { useState } from 'react'
import type { FormEvent } from 'react'
import { enquiryLimits, enquiryTopics } from '../../../../config/siteSettings'
import { submitEnquiry } from '../../../../services/enquiryService'

export function EnquiryForm() {
  const [senderName, setSenderName] = useState('')
  const [contactInfo, setContactInfo] = useState('')
  const [topic, setTopic] = useState<string>(enquiryTopics[0])
  const [dojoDetails, setDojoDetails] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState('')

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const result = submitEnquiry({
      senderName,
      contactInfo,
      topic,
      dojoDetails,
      message,
    })

    if (!result.ok) {
      setError(result.message)
      setSubmitted('')
      return
    }

    setError('')
    setSubmitted(result.message)
    setSenderName('')
    setContactInfo('')
    setDojoDetails('')
    setMessage('')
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
        <label htmlFor="enquiry-contact">Phone or Email *</label>
        <input
          id="enquiry-contact"
          type="text"
          maxLength={enquiryLimits.maxContactLength}
          value={contactInfo}
          onChange={(e) => setContactInfo(e.target.value)}
          placeholder="e.g. +91 98765 43210 or email@example.com"
          required
        />
      </div>
      <div>
        <label htmlFor="enquiry-topic">Topic *</label>
        <select id="enquiry-topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
          {enquiryTopics.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        {topic === 'Get your dojo featured' && (
          <p className="form-hint">
            Want your Sambalpur training hall listed under <strong>Explore Dojos</strong>? Include your dojo name,
            locality, head instructor, and class timings below.
          </p>
        )}
      </div>
      {topic === 'Get your dojo featured' && (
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
            topic === 'Get your dojo featured'
              ? 'Share your training disciplines (Taolu/Sanda), camp schedule, coach details, and contact number…'
              : 'Write your question or enquiry here…'
          }
          required
        />
      </div>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {submitted && (
        <output className="block form-feedback">
          {submitted}
        </output>
      )}
      <button className="btn primary" type="submit">
        Send Enquiry <span aria-hidden="true">→</span>
      </button>
    </form>
  )
}
