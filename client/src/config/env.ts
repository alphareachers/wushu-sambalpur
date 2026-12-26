export const env = {
  appName: import.meta.env.VITE_APP_NAME || "Sambalpur Wushu District Association",
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/+$/, ""),
  mediaBaseUrl: import.meta.env.VITE_MEDIA_BASE_URL || `${import.meta.env.BASE_URL}images`,
  googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || "",
  baseUrl: import.meta.env.BASE_URL,
} as const;
