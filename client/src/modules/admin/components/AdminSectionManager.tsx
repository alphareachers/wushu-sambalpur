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
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import {
  prependItem,
  removeById,
  replaceById,
  useAsyncData,
} from "../../../shared/hooks/useAsyncData";
import { notify } from "../../../shared/notifications/notify";
import { matchesSearchQuery, routePath } from "../../../shared/utils/routing";
import type { AdminSectionSchema, AuthUser, NoticeDisplayMode } from "../../../types";
import { AdminRecordForm } from "./AdminRecordForm";
import { AdminRecordRow } from "./AdminRecordRow";
import { recordHeading, recordMeta, resolveSectionPermissions } from "./adminSectionHelpers";

type ImagePreset = { readonly label: string; readonly value: string };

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

  const {
    canCreate,
    canEdit,
    canHide,
    canPublish,
    canDelete,
    canUploadGalleryPhotos,
    canUploadGalleryVideos,
    isNoticeSection,
    isTestimonials,
    canManageNotices,
  } = resolveSectionPermissions(user, schema);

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
        notify.error(result.message);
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
      const msg = targetId
        ? `Updated "${recordHeading(result.item)}" in ${schema.label}.`
        : result.message ||
          (result.savedAsDraft
            ? "Saved as draft. Someone with Publish rights must show it."
            : `Added "${recordHeading(result.item)}" to ${schema.label}.`);
      setStatusMessage(msg);
      if (result.savedAsDraft) {
        notify.info(msg);
      } else {
        notify.success(msg);
      }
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
        notify.error(result.message);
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
      notify.success(label);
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
        notify.error(result.message);
        return;
      }
      setData((prev) => (prev?.ok ? { ...prev, items: removeById(prev.items, item.id) } : prev));
      const msg = `Deleted "${recordHeading(item)}" permanently.`;
      setStatusMessage(msg);
      notify.success(msg);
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
        notify.error(result.message);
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
      const msg = `"${recordHeading(item)}" ${label}.`;
      setStatusMessage(msg);
      notify.success(msg);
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
        {filtered.map((item) => (
          <AdminRecordRow
            key={item.id}
            item={item}
            sectionKey={schema.key}
            isNoticeSection={isNoticeSection}
            isTestimonials={isTestimonials}
            canManageNotices={canManageNotices}
            canEdit={canEdit}
            canHide={canHide}
            canPublish={canPublish}
            canDelete={canDelete}
            isRowBusy={busyId === item.id}
            isConfirming={confirmDeleteId === item.id}
            onNoticeChange={(next) => void handleNoticeChange(item, next)}
            onEdit={() => {
              setActionError("");
              setEditing(item);
            }}
            onToggleVisibility={() => void handleToggleVisibility(item)}
            onRequestDelete={() => setConfirmDeleteId(item.id)}
            onConfirmDelete={() => void handleDelete(item)}
            onCancelDelete={() => setConfirmDeleteId(null)}
          />
        ))}
      </div>

      {editing !== undefined && (
        <AdminRecordForm
          schema={schema}
          initial={editing ?? undefined}
          existingRecords={data.items}
          imagePresets={imagePresets}
          canManageNotices={canManageNotices}
          canUploadGalleryPhotos={canUploadGalleryPhotos}
          canUploadGalleryVideos={canUploadGalleryVideos}
          saving={saving}
          error={actionError}
          onCancel={() => setEditing(undefined)}
          onSave={handleSave}
        />
      )}
    </section>
  );
}
