import apiRequest from "../api/apiRequest";
import { conf } from "../conf";

const URL_ADMIN = `${conf.apiBaseURL}/admin/enquiries`;

const enquiriesServices = {
  // PUBLIC: website enquiry form
  // payload: { name, email, phone, message } required; { type, subject } optional
  submitEnquiry(department, payload) {
    const params = new URLSearchParams({ department }).toString();
    return apiRequest("POST", `${conf.apiBaseURL}/enquiry?${params}`, payload);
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
