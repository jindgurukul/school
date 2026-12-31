// lib/api/apiRequest.js

import { refreshToken } from "./tokenRefresh";
import tokenManager from "./tokenManager";

async function sendRequest(method, url, body = null, token = null) {
  const headers = {};
  if (!(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const options = {
    method,
    headers,
    credentials: 'include',
  };

  if (body) {
    options.body = body instanceof FormData ? body : JSON.stringify(body);
  }

  return fetch(url, options);
}

export default async function apiRequest(
  method,
  url,
  body = null,
  token = null,
) {
  try {
    let response = await sendRequest(method, url, body, token);

    // Only refresh if access token expired
    if (response.status === 401 && token) {
      const newToken = await refreshToken();
      if (!newToken) {
        return {
          success: false,
          status: 401,
          error: "Session expired",
        };
      }

      // Retry original request
      response = await sendRequest(method, url, body, newToken);

      // Still 401 with a freshly refreshed token → the session is dead
      // (revoked / logged out elsewhere): end it locally.
      if (response.status === 401) {
        tokenManager.clear();
      }
    }

    let data = {};
    let isJson = true;

    try {
      data = (await response.json()) ?? {};
    } catch {
      isJson = false; // e.g. a PHP error printed as plain text with HTTP 200
    }

    return {
      // Some endpoints answer HTTP 200 with { status: false } on failure.
      success: response.ok && isJson && data.status !== false,
      status: response.status,
      data,
      error:
        data.message ||
        data.error ||
        (isJson ? "Request failed" : "The server returned an invalid response"),
    };
  } catch (err) {
    return {
      success: false,
      status: 0,
      error: err.message,
    };
  }
}
