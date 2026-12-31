import { Suspense } from "react";
import { Theme } from "@radix-ui/themes";
import { Toaster } from "react-hot-toast";
import "@radix-ui/themes/styles.css";
import "./redixui.css";
import { AuthProvider } from "@/context/AuthContext";

export const metadata = {
  title: "Admin Panel",
  robots: { index: false, follow: false },
};

// Login + admin panel. The website header/footer are hidden on these routes
// (see components/layout/SiteOnly.js).
export default function RedixUiLayout({ children }) {
  return (
    <Theme className="redix-root">
      {/* URL hooks suspend while prerendering [id] / [slug] routes */}
      <Suspense fallback={null}>
        <AuthProvider>{children}</AuthProvider>
      </Suspense>
      <Toaster position="top-right" />
    </Theme>
  );
}
