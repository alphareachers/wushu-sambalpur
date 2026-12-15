import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { getSiteContact } from "../../../services/siteContentService";
import { ContactDetails } from "../../../shared/components/layout/ContactDetails";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { AssociationMap } from "../components/contact/AssociationMap";
import { EnquiryForm } from "../components/contact/EnquiryForm";

export function ContactPage() {
  const { hash } = useLocation();
  const { data: contact, loading, error, retry } = useAsyncData(getSiteContact);

  useEffect(() => {
    if (!contact || hash !== "#enquiry-form") return;
    const target = document.getElementById("enquiry-form");
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [contact, hash]);

  if (loading || error || !contact) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  return (
    <div className="contact-grid">
      <div className="contact-left-col">
        <div className="glass-panel">
          <p className="section-label">{contact.officeSection.eyebrow}</p>
          <h2>{contact.officeSection.title}</h2>
          <p className="contact-subtitle">{contact.officeSection.subtitle}</p>
          <ContactDetails full />
        </div>
        <AssociationMap />
      </div>
      <div className="glass-panel contact-form-panel" id="enquiry-form">
        <p className="section-label">{contact.formSection.eyebrow}</p>
        <h2>{contact.formSection.title}</h2>
        <p className="contact-subtitle">{contact.formSection.subtitle}</p>
        <EnquiryForm />
      </div>
    </div>
  );
}
