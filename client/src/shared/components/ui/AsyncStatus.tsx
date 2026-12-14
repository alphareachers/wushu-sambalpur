export function AsyncStatus({
  loading,
  error,
  onRetry,
  label = "Loading content...",
}: {
  loading: boolean;
  error: Error | null;
  onRetry?: () => void;
  label?: string;
}) {
  if (loading) {
    return (
      <output className="wrap status-shell" aria-live="polite">
        <div className="glass-panel center-card">
          <p>{label}</p>
        </div>
      </output>
    );
  }

  if (error) {
    return (
      <div className="wrap status-shell" role="alert">
        <div className="glass-panel center-card">
          <p>Could not load this section right now. Please try again.</p>
          {onRetry && (
            <div className="center-cta">
              <button type="button" className="btn" onClick={onRetry}>
                Try again
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
}
