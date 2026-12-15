import { useState } from "react";
import type { FormEvent } from "react";
import type { AdminRecordEnvelope } from "../../../services/adminContentService";
import type { AdminSectionSchema, MedalRecord, MedalTier } from "../../../types";

type ImagePreset = { readonly label: string; readonly value: string };

type AdminRecordFormProps = {
  schema: AdminSectionSchema;
  initial?: AdminRecordEnvelope;
  existingRecords: AdminRecordEnvelope[];
  imagePresets: readonly ImagePreset[];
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
      const list = initial?.media as Array<{ src?: string }> | undefined;
      values[field.key] = list?.[0]?.src ?? "";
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
  saving,
  error,
  onCancel,
  onSave,
}: AdminRecordFormProps) {
  const [values, setValues] = useState<Record<string, string | boolean>>(() =>
    buildInitialValues(schema, initial),
  );
  const [medals, setMedals] = useState<MedalRecord[]>(() =>
    Array.isArray(initial?.medals) ? (initial.medals as MedalRecord[]) : [],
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
        const src = typeof val === "string" ? val.trim() : "";
        if (src) {
          const isVideo = values.type === "videos";
          payload.media = [
            {
              id: `${initial?.id || "new"}-item-1`,
              src,
              alt: String(values.title || schema.singularLabel),
              kind: isVideo ? "video" : "photo",
            },
          ];
        }
      } else {
        payload[field.key] = val;
      }
    }
    if (schema.supportsMedals) {
      const cleanedMedals = medals.filter((m) => m.athlete.trim().length > 0);
      if (cleanedMedals.length > 0) payload.medals = cleanedMedals;
    }
    await onSave(payload);
  }

  return (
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
              return (
                <div key={field.key} className="admin-image-picker">
                  <label htmlFor={inputId}>{field.label}</label>
                  <select
                    aria-label={`${field.label} preset`}
                    value={imagePresets.some((p) => p.value === String(val)) ? String(val) : ""}
                    onChange={(e) => {
                      if (e.target.value) setValue(field.key, e.target.value);
                    }}
                  >
                    <option value="">Choose site preset or type URL below…</option>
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
                    placeholder="sections/arena.webp or https://..."
                  />
                </div>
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
}
