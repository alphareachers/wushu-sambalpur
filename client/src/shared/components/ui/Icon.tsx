import type { ReactNode } from "react";

export function Icon({ kind }: { kind: string }) {
  const paths: Record<string, ReactNode> = {
    moon: <path d="M20.5 14.2a8.4 8.4 0 0 1-10.7-10.7A8.7 8.7 0 1 0 20.5 14.2Z" />,
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2" />
      </>
    ),
    share: (
      <>
        <path d="m8 11 8-4m-8 6 8 4" />
        <circle cx="6" cy="12" r="2" />
        <circle cx="18" cy="6" r="2" />
        <circle cx="18" cy="18" r="2" />
      </>
    ),
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    more: <path d="m7 10 5 5 5-5" />,
    instagram: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <path d="M17 7h.01" strokeWidth="3" />
      </>
    ),
    facebook: <path d="M14 21v-8h3l.5-3H14V8c0-1 .4-2 2-2h2V3h-3c-3 0-5 2-5 5v2H7v3h3v8" />,
    youtube: (
      <>
        <rect x="2" y="5" width="20" height="14" rx="4" />
        <path d="m10 9 5 3-5 3Z" />
      </>
    ),
    whatsapp: (
      <>
        <path d="M5 19 3 21l1-5a9 9 0 1 1 4 4Z" />
        <path d="M8 8c0 4 4 8 8 8l1-2-3-1-1 1c-2-1-3-2-3-4l1-1-1-2Z" />
      </>
    ),
    person: (
      <>
        <circle cx="12" cy="8" r="3.2" />
        <path d="M5 20v-1.5a7 7 0 0 1 14 0V20" />
      </>
    ),
    eye: (
      <>
        <path d="M2 12s3.8-6 10-6 10 6 10 6-3.8 6-10 6-10-6-10-6Z" />
        <circle cx="12" cy="12" r="2.8" />
      </>
    ),
    eyeOff: (
      <>
        <path d="M3 3l18 18" />
        <path d="M10.6 6.2A10.7 10.7 0 0 1 12 6c6.2 0 10 6 10 6a17.6 17.6 0 0 1-3.3 3.9" />
        <path d="M6.6 6.6A17.7 17.7 0 0 0 2 12s3.8 6 10 6a10.6 10.6 0 0 0 4.4-.9" />
      </>
    ),
  };
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[kind]}
    </svg>
  );
}

export function OutlineIcon({ kind = "media" }: { kind?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {kind === "media" ? (
        <>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="8" cy="9" r="1.3" />
          <path d="m4 17 5-5 3 3 3-4 5 6" />
        </>
      ) : kind === "map" ? (
        <>
          <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 0 1 16 0Z" />
          <circle cx="12" cy="10" r="2.5" />
        </>
      ) : kind === "award" ? (
        <>
          <circle cx="12" cy="9" r="5" />
          <path d="m8 13-2 8 6-3 6 3-2-8" />
        </>
      ) : kind === "calendar" ? (
        <>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18" />
        </>
      ) : (
        <>
          <rect x="5" y="3" width="14" height="18" rx="2" />
          <path d="M9 8h6m-6 4h6m-6 4h3" />
        </>
      )}
    </svg>
  );
}
