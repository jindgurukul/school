"use client";

import { useCallback, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";

/**
 * can(key) → whether the logged-in admin has a permission key.
 * Superadmins have every permission (same rule as the sidebar).
 */
export default function useAdminAccess() {
  const { user } = useAuth();

  const access = useMemo(() => {
    const raw = user?.access;
    if (!raw) return {};
    if (typeof raw === "string") {
      try {
        return JSON.parse(raw) || {};
      } catch {
        return {};
      }
    }
    return raw;
  }, [user?.access]);

  const isSuperAdmin = user?.role === "superadmin";

  return useCallback((key) => isSuperAdmin || access[key] === true, [isSuperAdmin, access]);
}
