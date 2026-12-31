import { WEBSITES } from "@/lib/constants";

export const WEBSITE_KEYS = WEBSITES.map((w) => w.key);
// These work only together with at least one website key
export const WEBSITE_SECTION_KEYS = ["events-view", "events-create", "events-edit", "events-delete", "gallery"];

// Admin permission keys, grouped for the user edit page. `labels` replace the raw keys.
const accessConfig = [
  {
    group: "Websites",
    hint: "Which websites this admin manages. Includes the website's enquiries.",
    keys: WEBSITE_KEYS,
    labels: Object.fromEntries(WEBSITES.map((w) => [w.key, w.title])),
  },
  { group: "Events", hint: "Only for the chosen websites.", keys: ["events-view", "events-create", "events-edit", "events-delete"] },
  { group: "Gallery", hint: "Only for the chosen websites.", keys: ["gallery"] },
  { group: "Users", hint: "Shared by all websites.", keys: ["users-view", "users-create", "users-edit", "users-delete"] },
  {
    group: "Old enquiries",
    hint: "Enquiries received before the website keys changed.",
    keys: WEBSITES.map((w) => w.oldEnquiryKey),
    labels: Object.fromEntries(WEBSITES.map((w) => [w.oldEnquiryKey, w.title])),
  },
];

export default accessConfig;
