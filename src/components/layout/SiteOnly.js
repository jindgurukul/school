"use client";

import { usePathname } from "next/navigation";

// Hides the website header, footer, etc. on the login page and admin panel.
export default function SiteOnly({ children }) {
  const pathname = usePathname() || "";
  return /^\/(admin|login)(\/|$)/.test(pathname) ? null : children;
}
