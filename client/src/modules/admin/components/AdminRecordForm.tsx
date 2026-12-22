import { useState } from "react";
import type { FormEvent } from "react";
import { createPortal } from "react-dom";
import type { AdminRecordEnvelope } from "../../../services/adminContentService";
import { getImageUrl } from "../../../services/mediaService";
import { getNoticeMode } from "../../../shared/utils/notices";
import { isSafeUrl } from "../../../shared/utils/security";
import type {
  AdminSectionSchema,
  GalleryMediaItem,
  MedalRecord,
  MedalTier,
  NoticeDisplayMode,
} from "../../../types";
import { NoticeModeSelect } from "./AdminNoticeControls";
import { CloudinaryUploadField } from "./CloudinaryUploadField";
import { GalleryMediaField } from "./GalleryMediaField";

type ImagePreset = { readonly label: string; readonly value: string };

type AdminRecordFormProps = {
  schema: AdminSectionSchema;
  initial?: AdminRecordEnvelope;
  existingRecords: AdminRecordEnvelope[];
  imagePresets: readonly ImagePreset[];
  canManageNotices?: boolean;
  saving: boolean;
  error: string;
  onCancel: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
};

function buildInitialValues(schema: AdminSectionSchema, initial?: AdminRecordEnvelope) {
  const values: Record<string, string | boolean> = {};
  for (const field of schema.fields) {
    if (field.type === "checkbox") {
      values[field.key] = Boolean(initial?.[field.key]);
    } else if (field.type === "image") {
      const img = initial?.image as { src?: string } | undefined;
      values[field.key] = img?.src ?? "";
    } else if (field.type === "mediaItem") {
      values[field.key] = "";
    } else if (field.type === "select") {
      const raw = initial?.[field.key];
      values[field.key] = typeof raw === "string" && raw ? raw : (field.options?.[0] ?? "");
    } else {
      const raw = initial?.[field.key];
      values[field.key] = typeof raw === "string" ? raw : "";
    }
  }
  return values;
}

export function AdminRecordForm({
  schema,
  initial,
  existingRecords,
  imagePresets,
  canManageNotices,
  saving,
  error,
  onCancel,
  onSave,
}: AdminRecordFormProps) {
  const [values, setValues] = useState<Record<string, string | boolean>>(() =>
    buildInitialValues(schema, initial),
  );
  const [noticeDisplay, setNoticeDisplay] = useState<NoticeDisplayMode>(() =>
    getNoticeMode({ noticeDisplay: initial?.noticeDisplay as NoticeDisplayMode | undefined }),
  );
  const [medals, setMedals] = useState<MedalRecord[]>(() =>
    Array.isArray(initial?.medals) ? (initial.medals as MedalRecord[]) : [],
  );
  const [mediaItems, setMediaItems] = useState<GalleryMediaItem[]>(() =>
    Array.isArray(initial?.media) ? (initial.media as GalleryMediaItem[]) : [],
  );

  function setValue(key: string, next: string | boolean) {
    setValues((prev) => ({ ...prev, [key]: next }));
  }

  function addMedalRow() {
    setMedals((prev) => [
      ...prev,
      { athlete: "", medal: "Gold", tier: "State", event: "", trainingCentre: "", coach: "" },
    ]);
  }

  function updateMedal(index: number, patch: Partial<MedalRecord>) {
    setMedals((prev) => prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)));
  }

  function removeMedal(index: number) {
    setMedals((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const payload: Record<string, unknown> = {};
    for (const field of schema.fields) {
      const val = values[field.key];
      if (field.type === "image") {
        const src = typeof val === "string" ? val.trim() : "";
        if (src)
          payload.image = { src, alt: String(values.title || schema.singularLabel), kind: "photo" };
      } else if (field.type === "mediaItem") {
        const isVideo = values.type === "videos";
        const cleaned = mediaItems
          .filter((item) => item.src.trim().length > 0)
          .map((item, idx) => ({
            id: item.id || `${initial?.id || "new"}-item-${idx + 1}`,
            src: item.src.trim(),
            alt: item.alt || String(values.title || schema.singularLabel),
            kind: isVideo ? "video" : "photo",
          }));
        if (cleaned.length > 0) {
          payload.media = cleaned;
        }
      } else {
        payload[field.key] = val;
      }
    }
    if (schema.supportsMedals) {
      const cleanedMedals = medals.filter((m) => m.athlete.trim().length > 0);
      if (cleanedMedals.length > 0) payload.medals = cleanedMedals;
    }
    if (canManageNotices && (schema.key === "news" || schema.key === "events")) {
      payload.noticeDisplay = noticeDisplay;
    }
    await onSave(payload);
  }

  const modalNode = (
    <div className="admin-modal-backdrop">
      <dialog className="glass-panel admin-modal" open aria-labelledby="admin-form-title">
        <div className="admin-modal-head">
          <h3 id="admin-form-title">
            {initial ? `Edit ${schema.singularLabel}` : `Add ${schema.singularLabel}`}
          </h3>
          <button type="button" className="btn outline" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
        </div>

        <form className="contact-form admin-record-form" onSubmit={handleSubmit}>
          <div className="admin-privacy-guardrail" role="note">
            <strong>Minors &amp; Athlete Privacy Guardrail (DPDP Act 2023):</strong> Never publish
            personal phone numbers, home addresses, or dates of birth of minor athletes (under 18).
            Confirm parental/guardian consent before publishing junior athlete names or photos.
          </div>
          {schema.fields.map((field) => {
            const inputId = `admin-field-${field.key}`;
            const val = values[field.key];

            if (field.type === "checkbox") {
              return (
                <label className="remember-check" key={field.key}>
                  <input
                    id={inputId}
                    type="checkbox"
                    checked={Boolean(val)}
                    onChange={(e) => setValue(field.key, e.target.checked)}
                  />
                  <span>{field.label}</span>
                </label>
              );
            }

            if (field.type === "textarea") {
              return (
                <div key={field.key}>
                  <label htmlFor={inputId}>
                    {field.label}
                    {field.required ? " *" : ""}
                  </label>
                  <textarea
                    id={inputId}
                    rows={3}
                    maxLength={field.maxLength}
                    required={field.required}
                    value={String(val)}
                    onChange={(e) => setValue(field.key, e.target.value)}
                    placeholder={field.placeholder}
                  />
                </div>
              );
            }

            if (field.type === "select") {
              return (
                <div key={field.key}>
                  <label htmlFor={inputId}>
                    {field.label}
                    {field.required ? " *" : ""}
                  </label>
                  <select
                    id={inputId}
                    value={String(val)}
                    onChange={(e) => setValue(field.key, e.target.value)}
                  >
                    {(field.options ?? []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              );
            }

            if (field.type === "reportsTo") {
              const candidates = existingRecords.filter((rec) => rec.id !== initial?.id);
              return (
                <div key={field.key}>
                  <label htmlFor={inputId}>{field.label}</label>
                  <select
                    id={inputId}
                    value={String(val)}
                    onChange={(e) => setValue(field.key, e.target.value)}
                  >
                    <option value="">None (Top-level leader)</option>
                    {candidates.map((rec) => (
                      <option key={rec.id} value={rec.id}>
                        {String(rec.title || rec.id)}
                        {rec.designation ? ` (${String(rec.designation)})` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              );
            }

            if (field.type === "image") {
              const previewUrl = getImageUrl(String(val));
              return (
                <div key={field.key} className="admin-image-picker">
                  <label htmlFor={inputId}>{field.label}</label>
                  <CloudinaryUploadField
                    section={schema.key}
                    resourceType="image"
                    disabled={saving}
                    onUploaded={(assets) => {
                      if (assets[0]?.url) setValue(field.key, assets[0].url);
                    }}
                  />
                  <select
                    aria-label={`${field.label} preset`}
                    value={imagePresets.some((p) => p.value === String(val)) ? String(val) : ""}
                    onChange={(e) => {
                      if (e.target.value) setValue(field.key, e.target.value);
                    }}
                  >
                    <option value="">Or choose site preset / paste URL below…</option>
                    {imagePresets.map((preset) => (
                      <option key={preset.value} value={preset.value}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                  <input
                    id={inputId}
                    type="text"
                    value={String(val)}
                    onChange={(e) => setValue(field.key, e.target.value)}
                    placeholder="https://res.cloudinary.com/... or sections/arena.webp"
                  />
                  {String(val).trim() && isSafeUrl(previewUrl) && (
                    <img
                      className="cloudinary-preview-thumb"
                      src={previewUrl}
                      alt={String(values.title || field.label)}
                      loading="lazy"
                    />
                  )}
                </div>
              );
            }

            if (field.type === "mediaItem") {
              return (
                <GalleryMediaField
                  key={field.key}
                  section={schema.key}
                  label={field.label}
                  placeholder={field.placeholder}
                  albumType={values.type === "videos" ? "videos" : "photos"}
                  albumTitle={String(values.title || schema.singularLabel)}
                  items={mediaItems}
                  saving={saving}
                  onChange={setMediaItems}
                  onSuggestThumbnail={(thumbUrl) => {
                    if (!String(values.image || "").trim()) {
                      setValue("image", thumbUrl);
                    }
                  }}
                />
              );
            }

            return (
              <div key={field.key}>
                <label htmlFor={inputId}>
                  {field.label}
                  {field.required ? " *" : ""}
                </label>
                <input
                  id={inputId}
                  type={field.type === "date" ? "date" : field.type === "url" ? "url" : "text"}
                  maxLength={field.maxLength}
                  required={field.required}
                  value={String(val)}
                  onChange={(e) => setValue(field.key, e.target.value)}
                  placeholder={field.placeholder}
                />
              </div>
            );
          })}

          {schema.supportsMedals && (
            <div className="admin-medals-box">
              <div className="admin-medals-head">
                <strong>Attached Medals (Optional · Updates Achievements)</strong>
                <button type="button" className="btn outline" onClick={addMedalRow}>
                  + Add Medal
                </button>
              </div>
              {medals.map((row, idx) => (
                <div className="admin-medal-edit-row" key={idx}>
                  <input
                    type="text"
                    placeholder="Athlete name"
                    value={row.athlete}
                    onChange={(e) => updateMedal(idx, { athlete: e.target.value })}
                  />
                  <select
                    value={row.medal}
                    onChange={(e) =>
                      updateMedal(idx, { medal: e.target.value as MedalRecord["medal"] })
                    }
                  >
                    <option value="Gold">Gold</option>
                    <option value="Silver">Silver</option>
                    <option value="Bronze">Bronze</option>
                  </select>
                  <select
                    value={row.tier}
                    onChange={(e) => updateMedal(idx, { tier: e.target.value as MedalTier })}
                  >
                    <option value="State">State</option>
                    <option value="National">National</option>
                    <option value="International">International</option>
                  </select>
                  <button type="button" className="btn outline" onClick={() => removeMedal(idx)}>
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          {canManageNotices && (schema.key === "news" || schema.key === "events") && (
            <div>
              <label htmlFor="admin-field-notice-display">Public Notice Section Display</label>
              <NoticeModeSelect
                id="admin-field-notice-display"
                value={noticeDisplay}
                disabled={saving}
                onChange={setNoticeDisplay}
              />
            </div>
          )}

          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}

          <div className="auth-session-actions">
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? "Saving…" : initial ? "Save Changes" : `Create ${schema.singularLabel}`}
            </button>
            <button type="button" className="btn outline" onClick={onCancel} disabled={saving}>
              Cancel
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );

  if (typeof document === "undefined") return modalNode;
  const portalRoot = document.querySelector(".site") ?? document.body;
  return createPortal(modalNode, portalRoot);
}
