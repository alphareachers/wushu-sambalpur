export function SectionBackdrop({ src }: { src?: string }) {
  if (!src) return null;
  return <img className="section-backdrop" src={src} alt="" loading="lazy" decoding="async" />;
}
