export const isAdminUser = (user) => user?.role === "admin" || user?.role === "superadmin";

// Where an account lands after login: admins get the panel, everyone else the welcome page
export const homePath = (user) => (isAdminUser(user) ? "/admin" : "/dashboard");
