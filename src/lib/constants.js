// The school websites managed here. `key` is fixed by the API (src/departments.php):
// it is the "department" of events, albums and enquiries, and also the access key
// that lets an admin manage that website.
// `oldEnquiryKey`: enquiries received before the keys were unified are stored under it.
export const WEBSITES = [
  { key: "jindgurukul", title: "Jind Gurukul", oldEnquiryKey: "jind-gurukul" },
  { key: "jindvidyapeeth", title: "Jind Vidyapeeth", oldEnquiryKey: "jind-vidyapeeth" },
  { key: "haridwardps", title: "Haridwar DPS", oldEnquiryKey: "haridwar-dps" },
];

// The website this project is: its own forms send enquiries with this key
export const SITE_DEPARTMENT = "jindgurukul";

export const websiteTitle = (key) => WEBSITES.find((w) => w.key === key)?.title || key || "—";
