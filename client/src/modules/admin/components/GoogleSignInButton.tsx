import { useEffect, useRef, useState } from "react";
import { loginWithGoogle } from "../../../services/authService";

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleIdApi {
  initialize: (options: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    ux_mode?: "popup" | "redirect";
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: "outline" | "filled_blue" | "filled_black";
      size?: "large" | "medium" | "small";
      text?: "signin_with" | "signup_with" | "continue_with" | "signin";
      shape?: "rectangular" | "pill" | "circle" | "square";
      width?: number;
      logo_alignment?: "left" | "center";
    },
  ) => void;
}

type GoogleWindow = Window & {
  google?: {
    accounts?: {
      id?: GoogleIdApi;
    };
  };
};

const GSI_SCRIPT_ID = "google-identity-services-script";
const GSI_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("Browser required"));
  const gsi = (window as GoogleWindow).google?.accounts?.id;
  if (gsi) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const existing = document.getElementById(GSI_SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Failed to load Google script")), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.id = GSI_SCRIPT_ID;
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Unable to load Google Sign-In script."));
    document.head.appendChild(script);
  });
}

export function GoogleSignInButton({
  clientId,
  rememberMe,
  disabled,
  onSuccess,
  onError,
}: {
  clientId: string;
  rememberMe: boolean;
  disabled?: boolean;
  onSuccess: () => void;
  onError: (message: string) => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const rememberRef = useRef(rememberMe);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  const [scriptReady, setScriptReady] = useState(false);
  const [scriptError, setScriptError] = useState("");

  useEffect(() => {
    rememberRef.current = rememberMe;
    onSuccessRef.current = onSuccess;
    onErrorRef.current = onError;
  }, [rememberMe, onSuccess, onError]);

  useEffect(() => {
    if (!clientId) return;
    let active = true;

    loadGoogleIdentityScript()
      .then(() => {
        if (!active) return;
        const gsi = (window as GoogleWindow).google?.accounts?.id;
        const host = hostRef.current;
        if (!gsi || !host) return;

        gsi.initialize({
          client_id: clientId,
          ux_mode: "popup",
          callback: async (res) => {
            onErrorRef.current("");
            if (!res.credential) {
              onErrorRef.current("Google sign-in did not return an identity token.");
              return;
            }
            const loginResult = await loginWithGoogle({
              credential: res.credential,
              rememberMe: rememberRef.current,
            });
            if (!loginResult.ok) {
              onErrorRef.current(loginResult.message);
              return;
            }
            onSuccessRef.current();
          },
        });

        host.replaceChildren();
        const buttonWidth = Math.min(400, Math.max(240, host.clientWidth || 360));
        const isDark = document.querySelector(".site")?.classList.contains("dark-site");
        gsi.renderButton(host, {
          theme: isDark ? "filled_black" : "outline",
          size: "large",
          text: "continue_with",
          shape: "pill",
          width: buttonWidth,
          logo_alignment: "center",
        });
        setScriptReady(true);
      })
      .catch(() => {
        if (!active) return;
        setScriptError("Google Sign-In could not load (check network or ad-blocker).");
      });

    return () => {
      active = false;
    };
  }, [clientId]);

  if (!clientId) return null;

  return (
    <div className="google-signin-section">
      <div className="login-divider">
        <span>or continue with</span>
      </div>
      <div
        ref={hostRef}
        className={`google-signin-host${disabled ? " is-disabled" : ""}`}
        aria-busy={!scriptReady && !scriptError}
      />
      {scriptError && <p className="login-google-hint">{scriptError}</p>}
    </div>
  );
}
