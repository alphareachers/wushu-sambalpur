import { ActionLink } from "../../../shared/components/ui/ActionLink";
import { ShareTestimonialForm } from "../components/about/ShareTestimonialForm";
import { TestimonialsSection } from "../components/about/TestimonialsSection";

export function TestimonialsPage() {
  return (
    <>
      <TestimonialsSection showHeading={false} />
      <ShareTestimonialForm />
      <div className="center-cta">
        <ActionLink to="dojos">Explore Affiliated Dojos</ActionLink>
        <ActionLink to="contact" secondary>
          Contact Office
        </ActionLink>
      </div>
    </>
  );
}
