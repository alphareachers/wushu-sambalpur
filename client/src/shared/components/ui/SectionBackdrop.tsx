export function SectionBackdrop({ src, lightSrc }: { src?: string; lightSrc?: string }) {
  if (!src && !lightSrc) return null;
  return (
    <>
      {src && (
        <img
          className="section-backdrop section-backdrop-dark"
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
        />
      )}
      {lightSrc && (
        <img
          className="section-backdrop section-backdrop-light"
          src={lightSrc}
          alt=""
          loading="lazy"
          decoding="async"
        />
      )}
    </>
  );
}
