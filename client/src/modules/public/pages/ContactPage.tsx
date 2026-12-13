import { ContactDetails } from "../../../shared/components/layout/ContactDetails";
import { AssociationMap } from "../components/contact/AssociationMap";
import { EnquiryForm } from "../components/contact/EnquiryForm";

export function ContactPage() {
  return (
    <div className="contact-grid">
      <div className="contact-left-col">
        <div className="glass-panel">
          <p className="section-label">Office Info</p>
          <h2>District Office</h2>
          <p className="mb-4">
            Visit, call, or email our Sambalpur office for dojo affiliation, camps, and enquiries.
          </p>
          <ContactDetails full />
        </div>
        <AssociationMap />
      </div>
      <div className="glass-panel contact-form-panel">
        <p className="section-label">Enquiry Form</p>
        <h2>Send a Message</h2>
        <p className="mb-4">
          Select a topic, including featuring your dojo on Explore Dojos, and write to our team.
        </p>
        <EnquiryForm />
      </div>
    </div>
  );
}
