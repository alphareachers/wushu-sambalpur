import type { AdminRecordEnvelope } from "../../../services/adminContentService";
import { getImageUrl } from "../../../services/mediaService";
import { Icon } from "../../../shared/components/ui/Icon";
import { getNoticeMode } from "../../../shared/utils/notices";
import { isSafeUrl } from "../../../shared/utils/security";
import type { AdminSectionKey, NoticeDisplayMode } from "../../../types";
import { NoticeModeSelect } from "./AdminNoticeControls";
import { recordHeading, recordMeta } from "./adminSectionHelpers";

export function AdminRecordRow({
  item,
  sectionKey,
  isNoticeSection,
  isTestimonials,
  canManageNotices,
  canEdit,
  canHide,
  canPublish,
  canDelete,
  isRowBusy,
  isConfirming,
  onNoticeChange,
  onEdit,
  onToggleVisibility,
  onRequestDelete,
  onConfirmDelete,
  onCancelDelete,
}: {
  item: AdminRecordEnvelope;
  sectionKey: AdminSectionKey;
  isNoticeSection: boolean;
  isTestimonials: boolean;
  canManageNotices: boolean;
  canEdit: boolean;
  canHide: boolean;
  canPublish: boolean;
  canDelete: boolean;
  isRowBusy: boolean;
  isConfirming: boolean;
  onNoticeChange: (mode: NoticeDisplayMode) => void;
  onEdit: () => void;
  onToggleVisibility: () => void;
  onRequestDelete: () => void;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
}) {
  const meta = recordMeta(item);
  const isDraftItem = Boolean(item.isDraft) || (isNoticeSection && Boolean(item.hidden));
  const visibilityLabel = isDraftItem ? "Draft" : item.hidden ? "Hidden" : "Live";
  const canToggleVisibility = item.hidden ? canPublish : canHide;
  const rawImage = item.image as { src?: string; alt?: string } | undefined;
  const photoUrl = rawImage?.src ? getImageUrl(rawImage.src) : "";
  const showMemberThumb = sectionKey === "members";
  const hasMemberPhoto = Boolean(showMemberThumb && photoUrl && isSafeUrl(photoUrl));

  return (
    <article className={`admin-record-row${item.hidden ? " is-hidden-record" : ""}`}>
      {showMemberThumb && (
        <div className="member-avatar admin-member-avatar" aria-hidden="true">
          {hasMemberPhoto ? (
            <img src={photoUrl} alt={rawImage?.alt || recordHeading(item)} loading="lazy" />
          ) : (
            <Icon kind="person" />
          )}
        </div>
      )}
      <div className="admin-record-info">
        <div className="admin-record-title-line">
          <strong>{recordHeading(item)}</strong>
          <span className={`portal-badge${item.hidden ? "" : " is-active-status"}`}>
            {isTestimonials && item.hidden && item.submissionStatus === "pending"
              ? "Pending Approval"
              : visibilityLabel}
          </span>
          {isNoticeSection && item.noticeDisplay === "show" && (
            <span className="portal-badge is-active-status">Notice: Pinned</span>
          )}
          {isNoticeSection && item.noticeDisplay === "hide" && (
            <span className="portal-badge">Notice: Hidden</span>
          )}
        </div>
        {meta && <p className="admin-record-meta">{meta}</p>}
        {isTestimonials && typeof item.quote === "string" && item.quote && (
          <p className="admin-record-meta">“{item.quote}”</p>
        )}
      </div>

      <div className="admin-record-actions">
        {canManageNotices && (
          <NoticeModeSelect
            value={getNoticeMode({
              noticeDisplay: item.noticeDisplay as NoticeDisplayMode | undefined,
            })}
            disabled={isRowBusy}
            ariaLabel={`Notice visibility for ${recordHeading(item)}`}
            onChange={onNoticeChange}
          />
        )}
        {canEdit && (
          <button type="button" className="btn outline" disabled={isRowBusy} onClick={onEdit}>
            Edit
          </button>
        )}
        {canToggleVisibility && (
          <button
            type="button"
            className="btn outline"
            disabled={isRowBusy}
            onClick={onToggleVisibility}
          >
            {item.hidden
              ? isNoticeSection
                ? "Publish"
                : isTestimonials
                  ? "Approve & Publish"
                  : "Show"
              : "Hide"}
          </button>
        )}
        {canDelete &&
          (isConfirming ? (
            <>
              <button
                type="button"
                className="btn primary"
                disabled={isRowBusy}
                onClick={onConfirmDelete}
              >
                Confirm Delete
              </button>
              <button
                type="button"
                className="btn outline"
                disabled={isRowBusy}
                onClick={onCancelDelete}
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn outline"
              disabled={isRowBusy}
              onClick={onRequestDelete}
            >
              Delete
            </button>
          ))}
      </div>
    </article>
  );
}
