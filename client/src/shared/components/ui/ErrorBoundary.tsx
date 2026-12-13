import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";

type ErrorBoundaryState = { hasError: boolean };

/** Catches unexpected render errors without exposing stack traces or internal state to visitors. */
export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error details intentionally withheld from visitor UI per security standards.
  }

  render() {
    if (this.state.hasError) {
      return (
        <section className="wrap py-12">
          <div className="glass-panel text-center">
            <p className="section-label">Display Notice</p>
            <h2>Something went wrong</h2>
            <p className="mx-auto">
              We encountered an unexpected display issue. Please reload the page or return to the
              home view.
            </p>
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                this.setState({ hasError: false });
                window.location.hash = "#/";
              }}
            >
              Return Home
            </button>
          </div>
        </section>
      );
    }
    return this.props.children;
  }
}
