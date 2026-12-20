import { useState, type FormEvent } from "react";
import { getSiteSettings, updateSiteSettings } from "../../../services/rbacService";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { hasPermission } from "../../../shared/permissions/permissions";
import type { AuthUser, WebsiteSettingsData } from "../../../types";

export interface SiteSettingsPanelProps {
  user: AuthUser;
}

export default function SiteSettingsPanel({ user }: SiteSettingsPanelProps) {
  const { data, loading, error: loadError, retry } = useAsyncData(() => getSiteSettings(), []);
  const [draft, setDraft] = useState<WebsiteSettingsData | null>(null);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const canEdit = hasPermission(user, "settings.edit");

  if (loading || loadError || !data) {
    return <AsyncStatus loading={loading} error={loadError} onRetry={retry} />;
  }

  const settings = draft ?? data;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canEdit) return;
    setSaving(true);
    setActionError(null);
    setNotice(null);
    try {
      const saved = await updateSiteSettings(settings);
      setDraft(saved);
      setNotice("District website settings updated successfully.");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to save website settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="glass-panel rbac-panel">
      <div className="rbac-section-head">
        <div>
          <h3>Website Settings</h3>
          <p className="section-sub">Updates bar, sponsors strip, and contact details.</p>
        </div>
      </div>

      {actionError && (
        <p className="form-error" role="alert">
          {actionError}
        </p>
      )}
      {notice && <output className="rbac-success-msg">{notice}</output>}

      <form className="contact-form" onSubmit={handleSubmit}>
        <div className="rbac-form-grid">
          <div className="rbac-field">
            <label htmlFor="setting-ticker-label">Updates Ticker Label</label>
            <input
              id="setting-ticker-label"
              type="text"
              value={settings.tickerLabel}
              disabled={!canEdit}
              onChange={(e) => setDraft({ ...settings, tickerLabel: e.target.value })}
            />
          </div>

          <div className="rbac-field">
            <label htmlFor="setting-contact-email">Official Email</label>
            <input
              id="setting-contact-email"
              type="email"
              value={settings.contactEmail}
              disabled={!canEdit}
              onChange={(e) => setDraft({ ...settings, contactEmail: e.target.value })}
            />
          </div>

          <div className="rbac-field">
            <label htmlFor="setting-contact-phone">Official Phone</label>
            <input
              id="setting-contact-phone"
              type="text"
              value={settings.contactPhone}
              disabled={!canEdit}
              onChange={(e) => setDraft({ ...settings, contactPhone: e.target.value })}
            />
          </div>

          <div className="rbac-field">
            <label htmlFor="setting-address">Office Address</label>
            <input
              id="setting-address"
              type="text"
              value={settings.officeAddress}
              disabled={!canEdit}
              onChange={(e) => setDraft({ ...settings, officeAddress: e.target.value })}
            />
          </div>
        </div>

        <div className="rbac-checkbox-strip">
          <label>
            <input
              type="checkbox"
              checked={settings.tickerEnabled}
              disabled={!canEdit}
              onChange={(e) => setDraft({ ...settings, tickerEnabled: e.target.checked })}
            />{" "}
            Show Updates Ticker Bar
          </label>
          <label>
            <input
              type="checkbox"
              checked={settings.sponsorBarEnabled}
              disabled={!canEdit}
              onChange={(e) => setDraft({ ...settings, sponsorBarEnabled: e.target.checked })}
            />{" "}
            Show Sponsors & Affiliations Strip
          </label>
        </div>

        {canEdit && (
          <div className="form-actions">
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? "Saving…" : "Save Website Settings"}
            </button>
          </div>
        )}
      </form>
    </section>
  );
}
