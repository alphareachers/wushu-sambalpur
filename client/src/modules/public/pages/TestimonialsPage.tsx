import { ActionLink } from "../../../shared/components/ui/ActionLink";
import { TestimonialsSection } from "../components/about/TestimonialsSection";

export function TestimonialsPage() {
  return (
    <>
      <TestimonialsSection showHeading={false} />
      <div className="center-cta flex-wrap gap-3">
        <ActionLink to="dojos">Explore Affiliated Dojos</ActionLink>
        <ActionLink to="contact" secondary>
          Share Your Story
        </ActionLink>
      </div>
    </>
  );
}
