// API base URL, including /v1. Set NEXT_PUBLIC_BASE_API_URL for the live server.
const apiBaseURL = (
  process.env.NEXT_PUBLIC_BASE_API_URL || "http://localhost/jind-gurukul-api/v1"
).replace(/\/+$/, "");

export const conf = {
  apiBaseURL,
  // Uploaded files are served next to /v1, e.g. <api>/uploads/events/<file>
  uploadsURL: `${apiBaseURL.replace(/\/v1$/, "")}/uploads`,
};
