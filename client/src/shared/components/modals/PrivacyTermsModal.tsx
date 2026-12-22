import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getPrivacyPolicyContent } from "../../../services/siteContentService";
import type { PrivacyPolicyData } from "../../../types";
import { useAsyncData } from "../../hooks/useAsyncData";

interface PrivacyTermsModalProps {
  open: boolean;
  onClose: () => void;
  onAgree?: () => void;
}

function PrivacyTermsDialogBody({
  data,
  onClose,
  onAgree,
}: {
  data: PrivacyPolicyData;
  onClose: () => void;
  onAgree?: () => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [reachedBottom, setReachedBottom] = useState(false);

  const checkScrollPosition = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight <= 24;
    if (atBottom) setReachedBottom(true);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(checkScrollPosition, 40);
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", checkScrollPosition);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", checkScrollPosition);
    };
  }, [onClose, checkScrollPosition]);

  const modalNode = (
    <div
      className="admin-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <dialog
        className="glass-panel privacy-terms-dialog"
        open
        aria-labelledby="privacy-modal-title"
      >
        <div className="privacy-terms-head">
          <div>
            <p className="section-label">{data.eyebrow}</p>
            <h3 id="privacy-modal-title">{data.title}</h3>
          </div>
          <button
            type="button"
            className="icon modal-close"
            onClick={onClose}
            aria-label="Close privacy terms"
          >
            ×
          </button>
        </div>

        <div
          ref={scrollRef}
          className="privacy-terms-scroll"
          aria-label="Privacy policy terms text"
          onScroll={checkScrollPosition}
        >
          <p className="privacy-terms-intro">
            {data.intro} <span className="muted">(Updated {data.lastUpdated})</span>
          </p>

          <div className="privacy-prose-list">
            {data.sections.map((sec) => (
              <section className="privacy-prose-block" key={sec.id}>
                <h4>{sec.title}</h4>
                <ul>
                  {sec.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>

        <div className="privacy-terms-foot">
          {reachedBottom ? (
            <>
              <span className="privacy-read-ready">Terms reviewed</span>
              <div className="privacy-foot-actions">
                <button type="button" className="btn outline btn-sm" onClick={onClose}>
                  Close
                </button>
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => {
                    onAgree?.();
                    onClose();
                  }}
                >
                  I Agree
                </button>
              </div>
            </>
          ) : (
            <>
              <span className="privacy-scroll-cue">Scroll down to read all terms ↓</span>
              <div className="privacy-foot-actions">
                <button type="button" className="btn outline btn-sm" onClick={onClose}>
                  Close
                </button>
                <button
                  type="button"
                  className="btn outline btn-sm"
                  onClick={() => {
                    const el = scrollRef.current;
                    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
                  }}
                >
                  Read to Bottom ↓
                </button>
              </div>
            </>
          )}
        </div>
      </dialog>
    </div>
  );

  if (typeof document === "undefined") return modalNode;
  const portalRoot = document.querySelector(".site") ?? document.body;
  return createPortal(modalNode, portalRoot);
}

export function PrivacyTermsModal({ open, onClose, onAgree }: PrivacyTermsModalProps) {
  const { data } = useAsyncData(getPrivacyPolicyContent);
  if (!open || !data) return null;
  return <PrivacyTermsDialogBody data={data} onClose={onClose} onAgree={onAgree} />;
}
