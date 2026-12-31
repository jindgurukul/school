// Sites whose enquiries are managed here. `key` is the API department (each site
// posts to /enquiry?department=<key>) and also the admin access key, so changing
// a key hides its existing enquiries and removes the access already given.
export const DEPARTMENTS = [
  { key: "jind-gurukul", title: "Jind Gurukul" },
  { key: "jind-vidyapeeth", title: "Jind Vidyapeeth" },
  { key: "haridwar-dps", title: "Haridwar DPS" },
];

// The department this website's own enquiry form posts to
export const SITE_DEPARTMENT = "jind-gurukul";
