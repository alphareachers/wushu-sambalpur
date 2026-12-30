import { useState, type FormEvent } from "react";
import { forgotPassword, resetPasswordWithToken } from "../../../services/authService";
import { Icon } from "../../../shared/components/ui/Icon";
import { notify } from "../../../shared/notifications/notify";

export function ForgotPasswordPanel({
  initialEmail,
  emailLabel,
  emailPlaceholder,
  forgotPasswordHelp,
  onCancel,
  onPasswordResetDone,
}: {
  initialEmail: string;
  emailLabel: string;
  emailPlaceholder: string;
  forgotPasswordHelp: string;
  onCancel: () => void;
  onPasswordResetDone: (email: string, message: string) => void;
}) {
  const [step, setStep] = useState<"request" | "verify">("request");
  const [forgotEmail, setForgotEmail] = useState(initialEmail);
  const [recoveryCode, setRecoveryCode] = useState("");
  const [resetNewPass, setResetNewPass] = useState("");
  const [resetConfirmPass, setResetConfirmPass] = useState("");
  const [showResetPass, setShowResetPass] = useState(false);
  const [forgotMessage, setForgotMessage] = useState("");
  const [forgotError, setForgotError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleForgotSubmit(e: FormEvent) {
    e.preventDefault();
    const targetEmail = (forgotEmail || initialEmail).trim();
    setSubmitting(true);
    setForgotError("");
    setForgotMessage("");
    try {
      const res = await forgotPassword(targetEmail);
      if (!res.ok) {
        setForgotError(res.message);
        notify.error(res.message);
        return;
      }
      setForgotEmail(targetEmail);
      setForgotMessage(res.message);
      notify.success("Password recovery instructions sent. Check your inbox.");
      setStep("verify");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyCodeSubmit(e: FormEvent) {
    e.preventDefault();
    setForgotError("");
    if (resetNewPass !== resetConfirmPass) {
      const msg = "New password and confirmation do not match.";
      setForgotError(msg);
      notify.error(msg);
      return;
    }
    setSubmitting(true);
    try {
      const res = await resetPasswordWithToken({
        email: forgotEmail.trim(),
        code: recoveryCode.trim(),
        newPassword: resetNewPass,
        confirmPassword: resetConfirmPass,
      });
      if (!res.ok) {
        setForgotError(res.message);
        notify.error(res.message);
        return;
      }
      notify.success("Password reset completed successfully.");
      onPasswordResetDone(forgotEmail.trim(), res.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (step === "request") {
    return (
      <form className="contact-form login-form" onSubmit={handleForgotSubmit} noValidate>
        <p className="login-forgot-note">{forgotPasswordHelp}</p>
        <div>
          <label htmlFor="forgot-admin-email">{emailLabel}</label>
          <input
            id="forgot-admin-email"
            type="email"
            autoComplete="email"
            value={forgotEmail}
            onChange={(e) => setForgotEmail(e.target.value)}
            placeholder={emailPlaceholder}
            required
          />
        </div>
        {forgotError && (
          <p role="alert" className="form-error">
            {forgotError}
          </p>
        )}
        <button className="btn primary login-submit-btn" type="submit" disabled={submitting}>
          {submitting ? "Sending Recovery Code…" : "Send Recovery Code →"}
        </button>
        <div className="login-utility-row">
          <button
            type="button"
            className="forgot-link-btn"
            onClick={() => {
              setStep("verify");
              setForgotError("");
            }}
          >
            Already have a code?
          </button>
          <button type="button" className="forgot-link-btn" onClick={onCancel}>
            ← Back to Sign In
          </button>
        </div>
      </form>
    );
  }

  return (
    <form className="contact-form login-form" onSubmit={handleVerifyCodeSubmit} noValidate>
      {forgotMessage && <output className="rbac-success-msg">{forgotMessage}</output>}
      <div>
        <label htmlFor="forgot-verify-email">Registered Email</label>
        <input
          id="forgot-verify-email"
          type="email"
          autoComplete="email"
          value={forgotEmail}
          onChange={(e) => setForgotEmail(e.target.value)}
          required
        />
      </div>
      <div>
        <label htmlFor="forgot-recovery-code">6-Digit Recovery Code</label>
        <input
          id="forgot-recovery-code"
          type="text"
          inputMode="numeric"
          maxLength={6}
          autoComplete="one-time-code"
          value={recoveryCode}
          onChange={(e) => setRecoveryCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          placeholder="Enter 6-digit code from email"
          required
        />
      </div>
      <div>
        <label htmlFor="forgot-new-password">New Password</label>
        <div className="password-field-wrap">
          <input
            id="forgot-new-password"
            type={showResetPass ? "text" : "password"}
            autoComplete="new-password"
            value={resetNewPass}
            onChange={(e) => setResetNewPass(e.target.value)}
            placeholder="Min 8 chars (A-Z, a-z, 0-9, symbol)"
            required
          />
          <button
            type="button"
            className="password-eye-btn"
            aria-label={showResetPass ? "Hide password" : "Show password"}
            aria-pressed={showResetPass}
            onClick={() => setShowResetPass((v) => !v)}
          >
            <Icon kind={showResetPass ? "eyeOff" : "eye"} />
          </button>
        </div>
      </div>
      <div>
        <label htmlFor="forgot-confirm-password">Confirm New Password</label>
        <input
          id="forgot-confirm-password"
          type={showResetPass ? "text" : "password"}
          autoComplete="new-password"
          value={resetConfirmPass}
          onChange={(e) => setResetConfirmPass(e.target.value)}
          required
        />
      </div>
      {forgotError && (
        <p role="alert" className="form-error">
          {forgotError}
        </p>
      )}
      <button className="btn primary login-submit-btn" type="submit" disabled={submitting}>
        {submitting ? "Resetting Password…" : "Reset Password →"}
      </button>
      <div className="login-utility-row">
        <button
          type="button"
          className="forgot-link-btn"
          onClick={() => {
            setStep("request");
            setForgotError("");
          }}
        >
          Resend Recovery Code
        </button>
        <button type="button" className="forgot-link-btn" onClick={onCancel}>
          ← Back to Sign In
        </button>
      </div>
    </form>
  );
}
