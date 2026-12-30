import { useState, type FormEvent } from "react";
import { getSiteSettings, updateSiteSettings } from "../../../services/rbacService";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { SPONSOR_PAGE_KEYS, sponsorPageOptions } from "../../../shared/constants/navigation";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { hasPermission } from "../../../shared/permissions/permissions";
import { notify } from "../../../shared/notifications/notify";
import type { AuthUser, WebsiteSettingsData } from "../../../types";
import { AdminNoticeControls } from "./AdminNoticeControls";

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

  const settings: WebsiteSettingsData = {
    ...data,
    ...(draft ?? {}),
    sponsorPages: Array.isArray((draft ?? data).sponsorPages)
      ? (draft ?? data).sponsorPages
      : ["home"],
  };

  function toggleSponsorPage(pageKey: string, enabled: boolean) {
    if (!canEdit) return;
    const current = new Set(settings.sponsorPages);
    if (enabled) current.add(pageKey);
    else current.delete(pageKey);
    setDraft({
      ...settings,
      sponsorPages: SPONSOR_PAGE_KEYS.filter((k) => current.has(k)),
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canEdit) return;
    setSaving(true);
    setActionError(null);
    setNotice(null);
    try {
      const saved = await updateSiteSettings(settings);
      setDraft(saved);
      const msg = "District website settings updated successfully.";
      setNotice(msg);
      notify.success(msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save website settings.";
      setActionError(msg);
      notify.error(msg);
    } finally {
      setSaving(false);
    }
  }

  const enabledPageCount = settings.sponsorBarEnabled ? settings.sponsorPages.length : 0;

  return (
    <section className="glass-panel rbac-panel">
      <div className="rbac-section-head">
        <div>
          <h3>Website Settings</h3>
          <p className="section-sub">
            Updates bar, admin-controlled per-page sponsors strip, and contact details.
          </p>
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
          <label className="sponsor-check-inline">
            <input
              type="checkbox"
              checked={settings.tickerEnabled}
              disabled={!canEdit}
              onChange={(e) => setDraft({ ...settings, tickerEnabled: e.target.checked })}
            />
            <span>Show Updates Ticker Bar</span>
          </label>
          <label className="sponsor-check-inline">
            <input
              type="checkbox"
              checked={settings.sponsorBarEnabled}
              disabled={!canEdit}
              onChange={(e) => setDraft({ ...settings, sponsorBarEnabled: e.target.checked })}
            />
            <span>Show Sponsors &amp; Affiliations Strip</span>
          </label>
        </div>

        <div className={`sponsor-pages-box${settings.sponsorBarEnabled ? "" : " is-disabled"}`}>
          <div className="sponsor-pages-head">
            <div>
              <strong>Sponsors Visibility by Page</strong>
              <p className="section-sub">
                Choose which public pages show the Sponsors strip ({enabledPageCount} of{" "}
                {sponsorPageOptions.length} active).
              </p>
            </div>
            {canEdit && (
              <div className="sponsor-pages-actions">
                <button
                  type="button"
                  className="btn outline btn-sm"
                  disabled={!settings.sponsorBarEnabled}
                  onClick={() => setDraft({ ...settings, sponsorPages: [...SPONSOR_PAGE_KEYS] })}
                >
                  Show on All Pages
                </button>
                <button
                  type="button"
                  className="btn outline btn-sm"
                  disabled={!settings.sponsorBarEnabled}
                  onClick={() => setDraft({ ...settings, sponsorPages: [] })}
                >
                  Hide on All Pages
                </button>
              </div>
            )}
          </div>

          <div className="sponsor-pages-grid">
            {sponsorPageOptions.map((opt) => {
              const checked = settings.sponsorPages.includes(opt.key);
              return (
                <label className="sponsor-page-check" key={opt.key}>
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={!canEdit || !settings.sponsorBarEnabled}
                    onChange={(e) => toggleSponsorPage(opt.key, e.target.checked)}
                  />
                  <span>{opt.label}</span>
                </label>
              );
            })}
          </div>
        </div>

        {canEdit && (
          <div className="rbac-form-actions">
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? "Saving…" : "Save Website Settings"}
            </button>
          </div>
        )}
      </form>

      <AdminNoticeControls user={user} />
    </section>
  );
}
