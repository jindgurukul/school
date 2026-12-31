/* eslint-disable react-hooks/set-state-in-effect -- data is loaded in effects */
"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Flex,
  Box,
  Text,
  IconButton,
  Spinner,
  Avatar,
} from "@radix-ui/themes";
import { LuMenu, LuPanelLeftClose, LuPanelLeftOpen } from "react-icons/lu";
import { useAuth } from "@/context/AuthContext";
import { AdminWebsitesProvider } from "@/context/AdminWebsitesContext";
import { WEBSITES } from "@/lib/constants";
import { useRouter, usePathname } from "next/navigation";
import Sidebar, {
  ADMIN_HEADER_HEIGHT,
  SIDEBAR_COLLAPSED_WIDTH,
  SIDEBAR_WIDTH,
} from "@/components/admin/SideBar";

const AdminLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const sidebarRef = useRef(null);

  const { isAuthenticated, initializing: loading, user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  // Close sidebar on route change on mobile
  useEffect(() => {
    if (isMobile) {
      setSidebarOpen(false);
    }
  }, [pathname, isMobile]);

  // 🔥 AUTH PROTECTION
  useEffect(() => {
    if (!loading) {
      if (!isAuthenticated) {
        router.replace("/login"); // redirect to login
        return
      }

      // checking user is admin or superadmin
      if (user.role !== 'admin' && user.role !== 'superadmin') {
        router.replace("/dashboard"); // normal users only get the welcome page
        return
      }
    }
  }, [loading, isAuthenticated, user, router]);

  // 🔥 WINDOW FIX
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth <= 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // 🔥 CLOSE ON OUTSIDE CLICK
  useEffect(() => {
    const handleClickOutside = (event) => {
      // Do nothing if the sidebar is not open or if the click is inside the sidebar
      if (!sidebarOpen || !sidebarRef.current || sidebarRef.current.contains(event.target)) {
        return;
      }
      // Close sidebar if it's a mobile view
      if (isMobile) setSidebarOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [sidebarOpen, isMobile]);

  // Remember the desktop collapsed/expanded choice between visits.
  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem("admin-sidebar-collapsed") === "1");
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("admin-sidebar-collapsed", collapsed ? "1" : "0");
    } catch {}
  }, [collapsed]);

  // Header title from the URL, e.g. /admin/publications/patrika-subscriber -> "Patrika Subscriber"
  const pageTitle = (() => {
    const parts = (pathname || "")
      .split("/")
      .filter((p) => p && p !== "admin" && !/^\d+$/.test(p) && !p.startsWith("["));
    const last = parts[parts.length - 1];
    if (!last) return "Dashboard";
    const site = WEBSITES.find((w) => w.key === last || w.oldEnquiryKey === last);
    if (site) return site.title;
    return last.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  })();

  // Prevent flashing of admin panel until auth check completes
  if (loading) {
    return (
      <Flex align="center" justify="center" style={{ height: "100vh" }}>
        <Flex align="center" gap="2">
          <Spinner size="3" />
          <Text size="4" weight="bold">Checking authentication...</Text>
        </Flex>
      </Flex>
    );
  }

  // Not logged in, or not an admin: the effect above redirects.
  if (!isAuthenticated || (user.role !== "admin" && user.role !== "superadmin")) return null;

  const sidebarWidth = isMobile
    ? 0
    : collapsed
      ? SIDEBAR_COLLAPSED_WIDTH
      : SIDEBAR_WIDTH;

  const toggleSidebar = () => {
    if (isMobile) setSidebarOpen((v) => !v);
    else setCollapsed((v) => !v);
  };

  const ToggleIcon = isMobile
    ? LuMenu
    : collapsed
      ? LuPanelLeftOpen
      : LuPanelLeftClose;

  return (
    <AdminWebsitesProvider>
      <Flex style={{ minHeight: "100vh", position: "relative" }}>
        <Sidebar
          ref={sidebarRef}
          isOpen={sidebarOpen || !isMobile}
          isMobile={isMobile}
          collapsed={!isMobile && collapsed}
          onExpand={() => setCollapsed(false)}
          onCollapse={() => setCollapsed(true)}
          onClose={() => setSidebarOpen(false)}
          logout={logout}
        />

        {/* Dim the page behind the mobile drawer */}
        {isMobile && sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.3)",
              zIndex: 45,
            }}
          />
        )}

        <Box
          style={{
            flexGrow: 1,
            marginLeft: sidebarWidth,
            transition: "margin-left 0.25s ease",
            minWidth: 0,
          }}
        >
          <Flex
            justify="between"
            align="center"
            gap="3"
            style={{
              height: ADMIN_HEADER_HEIGHT,
              padding: "0 1rem",
              borderBottom: "1px solid var(--gray-a5)",
              background: "var(--color-panel-solid, #fff)",
              position: "sticky",
              top: 0,
              zIndex: 40,
            }}
          >
            <Flex align="center" gap="3" style={{ minWidth: 0 }}>
              {/* When expanded on desktop, the collapse button lives in the sidebar. */}
              {(isMobile || collapsed) && (
                <IconButton
                  size="2"
                  variant="ghost"
                  color="gray"
                  onClick={toggleSidebar}
                  title={isMobile ? "Open menu" : "Expand sidebar"}
                >
                  <ToggleIcon size={18} />
                </IconButton>
              )}

              <Text
                size="3"
                weight="bold"
                style={{
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {pageTitle}
              </Text>
            </Flex>

            <Flex align="center" gap="3">
              {user && (
                <Flex
                  align="center"
                  gap="2"
                  pl="3"
                  style={{ borderLeft: "1px solid var(--gray-a5)" }}
                >
                  <Avatar
                    size="2"
                    radius="full"
                    src={user.avatar || undefined}
                    fallback={(user.name || "A").charAt(0).toUpperCase()}
                  />
                  {!isMobile && (
                    <Box style={{ lineHeight: 1.2 }}>
                      <Text as="div" size="2" weight="medium">
                        {user.name}
                      </Text>
                      <Text
                        as="div"
                        color="gray"
                        className="capitalize"
                        style={{ fontSize: 11 }}
                      >
                        {user.role}
                      </Text>
                    </Box>
                  )}
                </Flex>
              )}
            </Flex>
          </Flex>

          <Box style={{ padding: "1rem" }}>{children}</Box>
        </Box>
      </Flex>
    </AdminWebsitesProvider>
  );
};

export default AdminLayout;
