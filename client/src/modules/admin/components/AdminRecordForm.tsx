import { useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import type { AdminRecordEnvelope } from "../../../services/adminContentService";
import { getNoticeMode } from "../../../shared/utils/notices";
import type {
  AdminSectionSchema,
  GalleryMediaItem,
  MedalRecord,
  NoticeDisplayMode,
} from "../../../types";
import { AdminImageField } from "./AdminImageField";
import { AdminMedalsField } from "./AdminMedalsField";
import { NoticeModeSelect } from "./AdminNoticeControls";
import { buildInitialFormValues, buildRecordSubmitPayload } from "./adminFormPayload";
import { GalleryMediaField } from "./GalleryMediaField";

type ImagePreset = { readonly label: string; readonly value: string };

type AdminRecordFormProps = {
  schema: AdminSectionSchema;
  initial?: AdminRecordEnvelope;
  existingRecords: AdminRecordEnvelope[];
  imagePresets: readonly ImagePreset[];
  canManageNotices?: boolean;
  canUploadGalleryPhotos?: boolean;
  canUploadGalleryVideos?: boolean;
  saving: boolean;
  error: string;
  onCancel: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
};

export function AdminRecordForm({
  schema,
  initial,
  existingRecords,
  imagePresets,
  canManageNotices,
  canUploadGalleryPhotos = true,
  canUploadGalleryVideos = true,
  saving,
  error,
  onCancel,
  onSave,
}: AdminRecordFormProps) {
  const [values, setValues] = useState<Record<string, string | boolean>>(() =>
    buildInitialFormValues(schema, initial),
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

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const payload = buildRecordSubmitPayload({
      schema,
      initialId: initial?.id,
      values,
      mediaItems,
      medals,
      noticeDisplay,
      canManageNotices,
    });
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

            if (field.type === "image" || field.type === "video") {
              return (
                <AdminImageField
                  key={field.key}
                  inputId={inputId}
                  section={schema.key}
                  resourceType={field.type}
                  label={field.label}
                  value={String(val)}
                  altFallback={String(values.title || field.label)}
                  placeholder={field.placeholder}
                  imagePresets={imagePresets}
                  disabled={saving}
                  onChange={(next) => setValue(field.key, next)}
                  onSuggestThumbnail={
                    field.type === "video"
                      ? (posterUrl) => {
                          if (!String(values.image || "").trim()) {
                            setValue("image", posterUrl);
                          }
                        }
                      : undefined
                  }
                />
              );
            }

            if (field.type === "mediaItem") {
              return (
                <GalleryMediaField
                  key={field.key}
                  section={schema.key}
                  label={field.label}
                  placeholder={field.placeholder}
                  albumTitle={String(values.title || schema.singularLabel)}
                  items={mediaItems}
                  canUploadPhotos={canUploadGalleryPhotos}
                  canUploadVideos={canUploadGalleryVideos}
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
            <AdminMedalsField
              medals={medals}
              onAdd={() =>
                setMedals((prev) => [
                  ...prev,
                  {
                    athlete: "",
                    medal: "Gold",
                    tier: "State",
                    event: "",
                    trainingCentre: "",
                    coach: "",
                  },
                ])
              }
              onUpdate={(idx, patch) =>
                setMedals((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)))
              }
              onRemove={(idx) => setMedals((prev) => prev.filter((_, i) => i !== idx))}
            />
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
