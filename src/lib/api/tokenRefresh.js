import { conf } from "../conf";
import tokenManager from "./tokenManager";

let refreshPromise = null;

// Gets a new access token. Parallel callers share one request.
export async function refreshToken() {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refresh_token = tokenManager.getRefreshToken();

    if (!refresh_token) {
      tokenManager.clear();
      return null;
    }

    // A hung refresh would block every request waiting on it: give up after 15s.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);

    let response;
    try {
      response = await fetch(`${conf.apiBaseURL}/auth/refresh-token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token }),
        // The API prefers its access_token cookie over the header, so the
        // refreshed cookie must be stored too.
        credentials: "include",
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.status) {
      // Only end the session when the server rejects it, not on a server error.
      if (response.status < 500) tokenManager.clear();
      return null;
    }

    tokenManager.setTokens(data.access_token, data.refresh_token);
    if (data.user) tokenManager.setUser({ ...tokenManager.getUser(), ...data.user });

    return data.access_token;
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}
