/* eslint-disable react-hooks/set-state-in-effect -- read after mount, so server and client render the same */
"use client";

import { useCallback, useEffect, useState } from "react";
import { useAdminWebsites } from "@/context/AdminWebsitesContext";

const KEY = "admin-website";

const read = () => {
  try {
    return localStorage.getItem(KEY) || "all";
  } catch {
    return "all";
  }
};

/**
 * [website, setWebsite]: the website being managed, "all" or the key of a website
 * this admin may manage. With only one website it is always that one.
 * Shared by the events and gallery pages and remembered between visits.
 * null until it has been read.
 */
export default function useWebsiteFilter() {
  const websites = useAdminWebsites();
  const [saved, setSaved] = useState(null);

  useEffect(() => setSaved(read()), []);

  const setWebsite = useCallback((value) => {
    setSaved(value);
    try {
      localStorage.setItem(KEY, value);
    } catch {}
  }, []);

  let website = saved;
  if (saved !== null) {
    if (websites.length === 1) website = websites[0].key;
    else if (!websites.some((w) => w.key === saved)) website = "all";
  }

  return [website, setWebsite];
}
