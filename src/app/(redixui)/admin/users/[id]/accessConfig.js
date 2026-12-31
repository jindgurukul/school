import { DEPARTMENTS } from "@/lib/constants";

// Admin permission keys, grouped for the user edit page
const accessConfig = [
  { group: "Users", keys: ["users-view", "users-create", "users-edit", "users-delete"] },
  { group: "Events", keys: ["events-view", "events-create", "events-edit", "events-delete"] },
  { group: "Gallery", keys: ["gallery"] },
  { group: "Enquiries", keys: DEPARTMENTS.map((d) => d.key) },
];

export default accessConfig;
