/**
 * API base URLs. Vite proxy forwards /api to admin backend (vite.config.ts).
 */
export const API = {
  /** Admin backend (proxied from /api when using npm run dev) */
  base: "",
  /** Service-pp-backend for sync (direct; CORS allowed) */
  servicePp: "http://localhost:5004",
  /** Service-provider backend files */
  spBackend: "http://localhost:5004",
} as const;

export const ENDPOINTS = {
  providers: "/api/providers/registrations",
  syncToAdmin: `${API.servicePp}/api/sync-to-admin`,
} as const;
