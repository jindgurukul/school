"use client";
import {
  Flex,
  Box,
  Text,
  IconButton,
  ScrollArea,
  Button,
  AlertDialog,
} from "@radix-ui/themes";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useEffect, useMemo, useState } from "react";
import {
  LuCalendarDays,
  LuChevronDown,
  LuImages,
  LuInbox,
  LuLayoutDashboard,
  LuLogOut,
  LuPanelLeftClose,
  LuSettings,
  LuUsers,
  LuX,
} from "react-icons/lu";
import { useAuth } from "@/context/AuthContext";
import { DEPARTMENTS } from "@/lib/constants";

const navItems = [
  { title: "Dashboard", icon: LuLayoutDashboard, path: "/admin", key: "dashboard" },
  {
    title: "Users",
    icon: LuUsers,
    path: "/admin/users",
    key: "users",
    subTabs: [
      { title: "All Users", path: "/admin/users", key: "users-view" },
      { title: "Add User", path: "/admin/users/new", key: "users-create" },
    ],
  },
  {
    title: "Events",
    icon: LuCalendarDays,
    path: "/admin/events",
    key: "events",
    subTabs: [
      { title: "All Events", path: "/admin/events", key: "events-view" },
      { title: "Add Event", path: "/admin/events/new", key: "events-create" },
    ],
  },
  { title: "Gallery", icon: LuImages, path: "/admin/gallery", key: "gallery" },
  {
    title: "Enquiries",
    icon: LuInbox,
    path: "/admin/inquiries",
    key: "inquiries",
    // One entry per department; the department name is also its access key
    subTabs: DEPARTMENTS.map((d) => ({
      title: d.title,
      path: `/admin/inquiries/${d.key}`,
      key: d.key,
    })),
  },
  {
    title: "Settings",
    icon: LuSettings,
    path: "/admin/settings",
    key: "settings",
    subTabs: [
      { title: "Profile", path: "/admin/settings/profile" },
      { title: "Security", path: "/admin/settings/security" },
    ],
  },
];

export const SIDEBAR_WIDTH = 250;
export const SIDEBAR_COLLAPSED_WIDTH = 68;
export const ADMIN_HEADER_HEIGHT = 60;

const Sidebar = React.forwardRef(
  (
    { isOpen, onClose, logout, collapsed = false, onExpand, onCollapse, isMobile },
    ref,
  ) => {
  const [openTabs, setOpenTabs] = useState({});
  const { user } = useAuth();
  const pathname = usePathname();
  const access = user?.access || {};
  const isSuperAdmin = user?.role === "superadmin";

  const hasAccess = (item) => {
    // Always allow Dashboard & Settings
    if (item.key === "dashboard" || item.key === "settings") {
      return true;
    }

    if (isSuperAdmin) return true;
    if (!item.key) return true;

    return access[item.key] === true;
  };

  const filterSubTabs = (subTabs, parentKey) => {
    return subTabs.filter((sub) => {
      // Always allow Settings subTabs
      if (parentKey === "settings") return true;

      if (isSuperAdmin) return true;
      if (!sub.key) return false;

      return access[sub.key] === true;
    });
  };

  const filteredNavItems = navItems
    .map((item) => {
      if (item.subTabs) {
        const allowedSubTabs = filterSubTabs(item.subTabs, item.key);
        if (allowedSubTabs.length === 0) return null;
        return { ...item, subTabs: allowedSubTabs };
      }
      return hasAccess(item) ? item : null;
    })
    .filter(Boolean);

  // The active link is the longest menu path the current URL starts with,
  // so "/admin/donations/stats" highlights "Donation Stats", not "All Donations".
  const activePath = useMemo(() => {
    const current = normalize(pathname || "");
    let best = null;
    filteredNavItems.forEach((item) => {
      const paths = item.subTabs
        ? item.subTabs.map((sub) => sub.path)
        : [item.path];
      paths.forEach((p) => {
        const n = normalize(p);
        const matches =
          current === n || (n !== "/admin" && current.startsWith(n + "/"));
        if (matches && (!best || n.length > best.length)) best = n;
      });
    });
    return best;
  }, [pathname, filteredNavItems]);

  const isActive = (p) => normalize(p) === activePath;
  const groupActive = (item) => item.subTabs?.some((sub) => isActive(sub.path));

  // Open the group that contains the current page.
  useEffect(() => {
    const group = filteredNavItems.find(groupActive);
    if (group) setOpenTabs((prev) => ({ ...prev, [group.title]: true }));
  }, [activePath]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleTab = (title) => {
    setOpenTabs((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  // In collapsed (icon-only) mode a group can't show its sub-links,
  // so clicking it expands the sidebar and opens that group.
  const onGroupClick = (title) => {
    if (collapsed) {
      onExpand?.();
      setOpenTabs((prev) => ({ ...prev, [title]: true }));
      return;
    }
    toggleTab(title);
  };

  const width = !isOpen ? 0 : collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH;
  const innerWidth = collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH;

  return (
    <Box
      ref={ref}
      className={`admin-sidebar${collapsed ? " collapsed" : ""}`}
      style={{
        width,
        background: "var(--color-panel-solid, #fff)",
        height: "100dvh",
        overflow: "hidden",
        transition: "width 0.25s ease",
        position: "fixed",
        top: 0,
        left: 0,
        borderRight: "1px solid var(--gray-a5)",
        zIndex: 50,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <style>{sidebarStyles}</style>

      {/* Brand — same height as the main header so their borders line up */}
      <Flex
        align="center"
        justify={collapsed ? "center" : "between"}
        style={{
          height: ADMIN_HEADER_HEIGHT,
          flexShrink: 0,
          padding: collapsed ? 0 : "0 16px",
          minWidth: innerWidth,
          borderBottom: "1px solid var(--gray-a5)",
        }}
      >
        <Link
          href="/"
          className="flex items-center gap-2 no-underline"
          title="Gurukul Vidyapeeth, Jind"
        >
          <Image
            src="/images/logo/gurukul-logo.webp"
            alt="logo"
            width={34}
            height={34}
            style={{ flexShrink: 0 }}
          />
          {!collapsed && (
            <Box>
              <Text
                as="div"
                size="2"
                weight="bold"
                style={{ lineHeight: 1.15, color: "var(--gray-12)" }}
              >
                Gurukul Vidyapeeth
              </Text>
              <Text
                as="div"
                color="gray"
                style={{ fontSize: 11, lineHeight: 1.2 }}
              >
                Admin Panel
              </Text>
            </Box>
          )}
        </Link>

        {isMobile ? (
          <IconButton size="1" onClick={onClose} variant="ghost" color="gray">
            <LuX size={16} />
          </IconButton>
        ) : (
          !collapsed && (
            <IconButton
              size="2"
              variant="ghost"
              color="gray"
              onClick={onCollapse}
              title="Collapse sidebar"
            >
              <LuPanelLeftClose size={18} />
            </IconButton>
          )
        )}
      </Flex>

      <ScrollArea type="hover" scrollbars="vertical" style={{ flexGrow: 1 }}>
        <nav style={{ padding: collapsed ? "10px 8px" : "10px", minWidth: innerWidth }}>
          {filteredNavItems.map((item) => {
            const Icon = item.icon;

            if (!item.subTabs) {
              return (
                <Link
                  key={item.title}
                  href={item.path}
                  title={collapsed ? item.title : undefined}
                  className={`sb-item${isActive(item.path) ? " active" : ""}`}
                >
                  {Icon && <Icon className="sb-icon" />}
                  <span className="sb-label">{item.title}</span>
                </Link>
              );
            }

            const open = !collapsed && !!openTabs[item.title];
            const activeGroup = groupActive(item);

            return (
              <div key={item.title}>
                <button
                  type="button"
                  onClick={() => onGroupClick(item.title)}
                  title={collapsed ? item.title : undefined}
                  className={`sb-item${
                    activeGroup ? (collapsed ? " active" : " group-active") : ""
                  }`}
                  aria-expanded={open}
                >
                  {Icon && <Icon className="sb-icon" />}
                  <span className="sb-label">{item.title}</span>
                  <LuChevronDown
                    className="sb-chevron"
                    style={{ transform: open ? "rotate(180deg)" : "none" }}
                  />
                </button>

                {open && (
                  <div className="sb-sub">
                    {item.subTabs.map((sub) => (
                      <Link
                        key={sub.path + sub.title}
                        href={sub.path}
                        className={`sb-subitem${isActive(sub.path) ? " active" : ""}`}
                      >
                        {sub.title}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </ScrollArea>

      <Box
        style={{
          padding: collapsed ? "12px 8px" : "12px 16px",
          minWidth: innerWidth,
          borderTop: "1px solid var(--gray-a5)",
        }}
      >
        <AlertDialog.Root>
          <AlertDialog.Trigger>
            {collapsed ? (
              <IconButton
                size="2"
                color="red"
                variant="soft"
                title="Logout"
                style={{ width: "100%", cursor: "pointer" }}
              >
                <LuLogOut size={16} />
              </IconButton>
            ) : (
              <Button
                size="2"
                color="red"
                variant="soft"
                style={{ width: "100%", cursor: "pointer" }}
              >
                <LuLogOut size={15} />
                Logout
              </Button>
            )}
          </AlertDialog.Trigger>
          <AlertDialog.Content maxWidth="400px">
            <AlertDialog.Title>Log out</AlertDialog.Title>
            <AlertDialog.Description size="2">
              Are you sure you want to log out?
            </AlertDialog.Description>
            <Flex gap="3" mt="4" justify="end">
              <AlertDialog.Cancel>
                <Button variant="soft" color="gray">
                  Cancel
                </Button>
              </AlertDialog.Cancel>
              <AlertDialog.Action>
                <Button color="red" onClick={logout}>
                  <LuLogOut size={14} />
                  Logout
                </Button>
              </AlertDialog.Action>
            </Flex>
          </AlertDialog.Content>
        </AlertDialog.Root>
      </Box>
    </Box>
  );
  },
);

const normalize = (p = "") => (p.length > 1 ? p.replace(/\/+$/, "") : p);

const sidebarStyles = `
  .admin-sidebar .sb-item {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 7px 10px;
    margin-bottom: 2px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--gray-11);
    font-size: 13.5px;
    font-weight: 500;
    text-align: left;
    text-decoration: none;
    cursor: pointer;
    transition: background 0.15s ease, color 0.15s ease;
  }
  .admin-sidebar .sb-item:hover {
    background: var(--gray-a3);
    color: var(--gray-12);
  }
  .admin-sidebar .sb-item.active {
    background: var(--accent-a3);
    color: var(--accent-11);
    font-weight: 600;
  }
  .admin-sidebar .sb-item.group-active {
    color: var(--gray-12);
  }
  .admin-sidebar .sb-item.active .sb-icon,
  .admin-sidebar .sb-item.group-active .sb-icon {
    color: var(--accent-11);
  }
  .admin-sidebar .sb-icon {
    flex-shrink: 0;
    width: 17px;
    height: 17px;
    color: var(--gray-10);
  }
  .admin-sidebar .sb-label {
    flex: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .admin-sidebar .sb-chevron {
    flex-shrink: 0;
    width: 14px;
    height: 14px;
    color: var(--gray-9);
    transition: transform 0.2s ease;
  }
  .admin-sidebar .sb-sub {
    margin: 2px 0 6px 18px;
    padding-left: 12px;
    border-left: 1px solid var(--gray-a5);
  }
  .admin-sidebar .sb-subitem {
    display: block;
    padding: 5px 10px;
    margin-bottom: 1px;
    border-radius: 6px;
    color: var(--gray-11);
    font-size: 13px;
    text-decoration: none;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    transition: background 0.15s ease, color 0.15s ease;
  }
  .admin-sidebar .sb-subitem:hover {
    background: var(--gray-a3);
    color: var(--gray-12);
  }
  .admin-sidebar .sb-subitem.active {
    background: var(--accent-a3);
    color: var(--accent-11);
    font-weight: 600;
  }
  .admin-sidebar.collapsed .sb-item {
    justify-content: center;
    padding: 9px 0;
  }
  .admin-sidebar.collapsed .sb-label,
  .admin-sidebar.collapsed .sb-chevron {
    display: none;
  }
  .admin-sidebar.collapsed .sb-icon {
    width: 19px;
    height: 19px;
  }
`;

Sidebar.displayName = "Sidebar";
export default Sidebar;
