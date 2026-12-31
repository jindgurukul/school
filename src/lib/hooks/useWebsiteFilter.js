/* eslint-disable react-hooks/set-state-in-effect -- read after mount, so server and client render the same */
"use client";

import { useCallback, useEffect, useState } from "react";
import { isWebsite } from "@/lib/constants";

const KEY = "admin-website";

const read = () => {
  try {
    const saved = localStorage.getItem(KEY);
    return isWebsite(saved) ? saved : "all";
  } catch {
    return "all";
  }
};

/**
 * [website, setWebsite]: the website being managed ("all" or a WEBSITES key).
 * Shared by the events and gallery pages and remembered between visits.
 * null until it has been read.
 */
export default function useWebsiteFilter() {
  const [website, setValue] = useState(null);

  useEffect(() => setValue(read()), []);

  const setWebsite = useCallback((value) => {
    setValue(value);
    try {
      localStorage.setItem(KEY, value);
    } catch {}
  }, []);

  return [website, setWebsite];
}
