import { useState } from "react";
import { Link } from "react-router-dom";
import {
  createAdminRecord,
  deleteAdminRecord,
  listAdminSection,
  setAdminRecordNoticeDisplay,
  setAdminRecordVisibility,
  updateAdminRecord,
  type AdminRecordEnvelope,
} from "../../../services/adminContentService";
import { getImageUrl } from "../../../services/mediaService";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { Icon } from "../../../shared/components/ui/Icon";
import {
  prependItem,
  removeById,
  replaceById,
  useAsyncData,
} from "../../../shared/hooks/useAsyncData";
import { hasPermission } from "../../../shared/permissions/permissions";
import { getNoticeMode } from "../../../shared/utils/notices";
import { matchesSearchQuery, routePath } from "../../../shared/utils/routing";
import { isSafeUrl } from "../../../shared/utils/security";
import type { AdminSectionSchema, AuthUser, NoticeDisplayMode } from "../../../types";
import { NoticeModeSelect } from "./AdminNoticeControls";
import { AdminRecordForm } from "./AdminRecordForm";

type ImagePreset = { readonly label: string; readonly value: string };

function recordHeading(item: AdminRecordEnvelope): string {
  return String(item.title || item.question || item.author || item.quote || item.id);
}

function recordMeta(item: AdminRecordEnvelope): string {
  const parts = [
    item.role,
    item.category,
    item.locality,
    item.designation,
    item.date || item.startDate,
    item.type,
    item.tag,
  ].filter((v): v is string => typeof v === "string" && v.length > 0);
  return parts.join(" · ");
}

export function AdminSectionManager({
  user,
  schema,
  imagePresets,
}: {
  user: AuthUser;
  schema: AdminSectionSchema;
  imagePresets: readonly ImagePreset[];
}) {
  const { data, loading, error, retry, setData } = useAsyncData(
    () => listAdminSection(schema.key),
    [schema.key],
  );
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<AdminRecordEnvelope | null | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  if (loading || error || !data) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  if (!data.ok) {
    return (
      <div className="glass-panel">
        <p role="alert" className="form-error">
          {data.message}
        </p>
        <button type="button" className="btn outline" onClick={retry}>
          Try again
        </button>
      </div>
    );
  }

  const canCreate =
    schema.allowCreate !== false &&
    (hasPermission(user, schema.createPermission) ||
      (schema.key === "gallery" && hasPermission(user, "gallery.upload_videos")));
  const canEdit = schema.allowEdit !== false && hasPermission(user, schema.editPermission);
  const canHide = hasPermission(user, schema.hidePermission);
  const publishPermission =
    schema.key === "news"
      ? "news.publish"
      : schema.key === "events"
        ? "events.publish"
        : schema.hidePermission;
  const canPublish = hasPermission(user, publishPermission);
  const canDelete = hasPermission(user, schema.deletePermission);
  const isNoticeSection = schema.key === "news" || schema.key === "events";
  const isTestimonials = schema.key === "testimonials";
  const canManageNotices = isNoticeSection && hasPermission(user, "notices.manage");

  const filtered = data.items.filter((item) =>
    matchesSearchQuery(search, [
      recordHeading(item),
      recordMeta(item),
      typeof item.summary === "string" ? item.summary : undefined,
      typeof item.bio === "string" ? item.bio : undefined,
      typeof item.answer === "string" ? item.answer : undefined,
    ]),
  );

  async function handleSave(payload: Record<string, unknown>) {
    setSaving(true);
    setActionError("");
    try {
      const targetId = editing?.id;
      const result = editing
        ? await updateAdminRecord(schema.key, editing.id, payload)
        : await createAdminRecord(schema.key, payload);
      if (!result.ok) {
        setActionError(result.message);
        return;
      }
      setData((prev) => {
        if (!prev?.ok) return prev;
        return {
          ...prev,
          items: targetId
            ? replaceById(prev.items, result.item)
            : prependItem(prev.items, result.item),
        };
      });
      setEditing(undefined);
      setStatusMessage(
        targetId
          ? `Updated "${recordHeading(result.item)}" in database.`
          : result.message ||
              (result.savedAsDraft
                ? "Saved as draft. Someone with Publish rights must show it."
                : `Added "${recordHeading(result.item)}" to database.`),
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleVisibility(item: AdminRecordEnvelope) {
    setStatusMessage("");
    setBusyId(item.id);
    try {
      const result = await setAdminRecordVisibility(schema.key, item.id, !item.hidden);
      if (!result.ok) {
        setStatusMessage(result.message);
        return;
      }
      setData((prev) =>
        prev?.ok ? { ...prev, items: replaceById(prev.items, result.item) } : prev,
      );
      const label = isTestimonials
        ? result.item.hidden
          ? `Hidden "${recordHeading(item)}" from visitor testimonials.`
          : `Approved and published "${recordHeading(item)}" to visitor testimonials.`
        : result.item.hidden
          ? `Hidden "${recordHeading(item)}" from visitor site.`
          : `Published "${recordHeading(item)}" back to visitor site.`;
      setStatusMessage(label);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(item: AdminRecordEnvelope) {
    setBusyId(item.id);
    try {
      const result = await deleteAdminRecord(schema.key, item.id);
      setConfirmDeleteId(null);
      if (!result.ok) {
        setStatusMessage(result.message);
        return;
      }
      setData((prev) => (prev?.ok ? { ...prev, items: removeById(prev.items, item.id) } : prev));
      setStatusMessage(`Deleted "${recordHeading(item)}" permanently.`);
    } finally {
      setBusyId(null);
    }
  }

  async function handleNoticeChange(item: AdminRecordEnvelope, mode: NoticeDisplayMode) {
    if (schema.key !== "news" && schema.key !== "events") return;
    setStatusMessage("");
    setBusyId(item.id);
    try {
      const result = await setAdminRecordNoticeDisplay(schema.key, item.id, mode);
      if (!result.ok) {
        setStatusMessage(result.message);
        return;
      }
      setData((prev) =>
        prev?.ok ? { ...prev, items: replaceById(prev.items, result.item) } : prev,
      );
      const label =
        mode === "show"
          ? "pinned to Notices"
          : mode === "hide"
            ? "hidden from Notices"
            : "set to Auto (Top 3)";
      setStatusMessage(`"${recordHeading(item)}" ${label}.`);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="glass-panel admin-section-panel" aria-labelledby="admin-active-section">
      <div className="admin-section-header">
        <div>
          <h2 id="admin-active-section">{schema.label}</h2>
          <p className="contact-subtitle">{schema.description}</p>
        </div>
        <div className="auth-session-actions">
          <Link className="btn outline" to={routePath(schema.visitorTarget)}>
            View Visitor Page ↗
          </Link>
          {canCreate && (
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                setActionError("");
                setEditing(null);
              }}
            >
              + Add {schema.singularLabel}
            </button>
          )}
        </div>
      </div>

      <div className="admin-toolbar">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`Search ${schema.label.toLowerCase()}…`}
          aria-label={`Search ${schema.label}`}
        />
        <span className="status-pill">
          {filtered.length} {filtered.length === 1 ? "item" : "items"}
        </span>
      </div>

      {statusMessage && <output className="block form-feedback">{statusMessage}</output>}

      <div className="admin-record-list">
        {filtered.map((item) => {
          const meta = recordMeta(item);
          const isConfirming = confirmDeleteId === item.id;
          const isRowBusy = busyId === item.id;
          const isDraftItem = Boolean(item.isDraft) || (isNoticeSection && Boolean(item.hidden));
          const visibilityLabel = isDraftItem ? "Draft" : item.hidden ? "Hidden" : "Live";
          const canToggleVisibility = item.hidden ? canPublish : canHide;
          const rawImage = item.image as { src?: string; alt?: string } | undefined;
          const photoUrl = rawImage?.src ? getImageUrl(rawImage.src) : "";
          const showMemberThumb = schema.key === "members";
          const hasMemberPhoto = Boolean(showMemberThumb && photoUrl && isSafeUrl(photoUrl));
          return (
            <article
              key={item.id}
              className={`admin-record-row${item.hidden ? " is-hidden-record" : ""}`}
            >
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
                    onChange={(next) => void handleNoticeChange(item, next)}
                  />
                )}
                {canEdit && (
                  <button
                    type="button"
                    className="btn outline"
                    disabled={isRowBusy}
                    onClick={() => {
                      setActionError("");
                      setEditing(item);
                    }}
                  >
                    Edit
                  </button>
                )}
                {canToggleVisibility && (
                  <button
                    type="button"
                    className="btn outline"
                    disabled={isRowBusy}
                    onClick={() => handleToggleVisibility(item)}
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
                        onClick={() => handleDelete(item)}
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        className="btn outline"
                        disabled={isRowBusy}
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="btn outline"
                      disabled={isRowBusy}
                      onClick={() => setConfirmDeleteId(item.id)}
                    >
                      Delete
                    </button>
                  ))}
              </div>
            </article>
          );
        })}
      </div>

      {editing !== undefined && (
        <AdminRecordForm
          schema={schema}
          initial={editing ?? undefined}
          existingRecords={data.items}
          imagePresets={imagePresets}
          canManageNotices={canManageNotices}
          saving={saving}
          error={actionError}
          onCancel={() => setEditing(undefined)}
          onSave={handleSave}
        />
      )}
    </section>
  );
}
