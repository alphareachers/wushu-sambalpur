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
      <output className="wrap block py-12" aria-live="polite">
        <div className="glass-panel text-center">
          <p>{label}</p>
        </div>
      </output>
    );
  }

  if (error) {
    return (
      <div className="wrap py-12" role="alert">
        <div className="glass-panel text-center">
          <p>Could not load this section right now. Please try again.</p>
          {onRetry && (
            <div className="center-cta mt-4">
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
