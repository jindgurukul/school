"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import apiRequest from "@/lib/api/apiRequest";
import { conf } from "@/lib/conf";
import { WEBSITES } from "@/lib/constants";
import useAdminAccess from "@/lib/hooks/useAdminAccess";

const AdminWebsitesContext = createContext([]);

/** Loads the websites the logged-in admin may manage: [{ key, title }] */
export function AdminWebsitesProvider({ children }) {
  const { access_token } = useAuth();
  const can = useAdminAccess();
  const [loaded, setLoaded] = useState(null);

  useEffect(() => {
    if (!access_token) return;
    let active = true;
    apiRequest("GET", `${conf.apiBaseURL}/admin/departments`, null, access_token).then((res) => {
      if (!active) return;
      if (res.success) setLoaded((res.data.data || []).map((d) => ({ key: d.department, title: d.name })));
      else if (res.status === 403) setLoaded([]); // no website key
    });
    return () => {
      active = false;
    };
  }, [access_token]);

  // Until the API has answered (or if it cannot), use the access keys of the login
  const websites = useMemo(() => loaded ?? WEBSITES.filter((w) => can(w.key)), [loaded, can]);

  return <AdminWebsitesContext.Provider value={websites}>{children}</AdminWebsitesContext.Provider>;
}

export const useAdminWebsites = () => useContext(AdminWebsitesContext);
