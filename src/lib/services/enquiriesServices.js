import apiRequest from "../api/apiRequest";
import { conf } from "../conf";

const URL_ADMIN = `${conf.apiBaseURL}/admin/enquiries`;

// The API saves only these fields. Anything else a form collects is added to
// the message as "Label: value" lines, so it is never lost.
const API_FIELDS = ["name", "email", "phone", "subject", "type", "message"];

const labelOf = (key) => {
  const words = key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

function mergeExtraFields(form) {
  const extra = Object.entries(form)
    .filter(([key, value]) => !API_FIELDS.includes(key) && String(value ?? "").trim())
    .map(([key, value]) => `${labelOf(key)}: ${String(value).trim()}`);
  return [(form.message ?? "").trim(), extra.join("\n")].filter(Boolean).join("\n\n");
}

const enquiriesServices = {
  // PUBLIC: website enquiry form
  // form: { name, email, phone, message } required; { type, subject } optional.
  // Any other field is merged into the message.
  submitEnquiry(department, form) {
    const params = new URLSearchParams({ department }).toString();
    return apiRequest("POST", `${conf.apiBaseURL}/enquiry?${params}`, {
      name: form.name,
      email: form.email,
      phone: form.phone,
      subject: form.subject,
      type: form.type,
      message: mergeExtraFields(form),
    });
  },

  // filters: department (required), page, limit, search, status
  getEnquiries(filters = {}, token) {
    const params = new URLSearchParams(filters).toString();
    return apiRequest("GET", `${URL_ADMIN}?${params}`, null, token);
  },

  // payload: { id, status, remark, type, department }
  updateEnquiry(payload, token) {
    return apiRequest("PUT", URL_ADMIN, payload, token);
  },

  // payload: { id }
  deleteEnquiry(payload, token) {
    return apiRequest("DELETE", URL_ADMIN, payload, token);
  },
};

export default enquiriesServices;
