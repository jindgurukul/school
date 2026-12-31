/* eslint-disable react-hooks/set-state-in-effect, react-hooks/purity -- data is loaded in effects */
"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Table,
  Flex,
  Text,
  Button,
  Spinner,
  Card,
  Badge,
} from "@radix-ui/themes";
import userServices from "@/lib/services/userServices";
import { useAuth } from "@/context/AuthContext";
import toast from "react-hot-toast";

import {
  FaChrome,
  FaFirefox,
  FaEdge,
  FaSafari,
  FaApple,
  FaWindows,
  FaAndroid,
  FaMobileAlt,
  FaLaptop,
  FaTabletAlt,
  FaGlobe,
} from "react-icons/fa";

const SessionsPage = () => {
  const { access_token } = useAuth();

  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  /*
  |--------------------------------------------------------------------------
  | PARSE DEVICE INFO
  |--------------------------------------------------------------------------
  | Supports:
  | 1. JSON string
  | 2. Object
  | 3. Array containing a device-info object
  */
  const parseDeviceInfo = (deviceInfo) => {
    if (!deviceInfo) {
      return {};
    }

    try {
      let parsed = deviceInfo;

      if (typeof deviceInfo === "string") {
        parsed = JSON.parse(deviceInfo);
      }

      if (Array.isArray(parsed)) {
        parsed = parsed[0] || {};
      }

      if (parsed && typeof parsed === "object") {
        return parsed;
      }

      return {};
    } catch (error) {
      console.error("Unable to parse device_info:", error);
      return {};
    }
  };

  /*
  |--------------------------------------------------------------------------
  | USER AGENT FALLBACK
  |--------------------------------------------------------------------------
  | Used only when a value is missing from device_info.
  */
  const parseUserAgent = (userAgent = "") => {
    const ua = userAgent.toLowerCase();

    let browser = "Unknown Browser";
    let browserVersion = "";
    let os = "Unknown OS";
    let osVersion = "";
    let deviceType = "desktop";

    if (ua.includes("edg/")) {
      browser = "Edge";
      browserVersion = userAgent.match(/Edg\/([\d.]+)/i)?.[1] || "";
    } else if (ua.includes("firefox/")) {
      browser = "Firefox";
      browserVersion = userAgent.match(/Firefox\/([\d.]+)/i)?.[1] || "";
    } else if (ua.includes("chrome/")) {
      browser = "Chrome";
      browserVersion = userAgent.match(/Chrome\/([\d.]+)/i)?.[1] || "";
    } else if (ua.includes("safari/")) {
      browser = "Safari";
      browserVersion = userAgent.match(/Version\/([\d.]+)/i)?.[1] || "";
    } else if (ua.includes("postmanruntime/")) {
      browser = "Postman Desktop";
      browserVersion = userAgent.match(/PostmanRuntime\/([\d.]+)/i)?.[1] || "";
    } else if (ua.includes("okhttp/")) {
      browser = "OkHttp";
      browserVersion = userAgent.match(/okhttp\/([\d.]+)/i)?.[1] || "";
    }

    if (ua.includes("windows")) {
      os = "Windows";
      deviceType = "desktop";
    } else if (ua.includes("android")) {
      os = "Android";
      deviceType = "mobile";
      osVersion = userAgent.match(/Android\s([\d.]+)/i)?.[1] || "";
    } else if (ua.includes("iphone") || ua.includes("ipad")) {
      os = ua.includes("ipad") ? "iPadOS" : "iOS";
      deviceType = ua.includes("ipad") ? "tablet" : "mobile";

      const iosVersion = userAgent.match(/OS\s([\d_]+)/i)?.[1];
      osVersion = iosVersion ? iosVersion.replaceAll("_", ".") : "";
    } else if (ua.includes("macintosh") || ua.includes("mac os")) {
      os = "macOS";
      deviceType = "desktop";
    } else if (ua.includes("linux")) {
      os = "Linux";
      deviceType = "desktop";
    }

    return {
      browser,
      browserVersion,
      os,
      osVersion,
      deviceType,
    };
  };

  /*
  |--------------------------------------------------------------------------
  | NORMALIZE SESSION DEVICE DATA
  |--------------------------------------------------------------------------
  | device_info has priority.
  | user_agent values are used as fallback.
  */
  const getSessionDeviceInfo = (session) => {
    const deviceInfo = parseDeviceInfo(session?.device_info);
    const fallback = parseUserAgent(session?.user_agent);

    const browser = deviceInfo.browser || fallback.browser || "Unknown Browser";

    const browserVersion =
      deviceInfo.browser_version || fallback.browserVersion || "";

    const os =
      deviceInfo.app_device_os || deviceInfo.os || fallback.os || "Unknown OS";

    const osVersion =
      deviceInfo.app_device_os_version ||
      deviceInfo.os_version ||
      fallback.osVersion ||
      "";

    const brand = deviceInfo.app_device_brand || deviceInfo.brand || "";

    const model =
      deviceInfo.app_device_model ||
      deviceInfo.model ||
      deviceInfo.model_hint ||
      "";

    let deviceType = deviceInfo.device_type || fallback.deviceType || "";

    if (!deviceType) {
      if (deviceInfo.is_tablet) {
        deviceType = "tablet";
      } else if (deviceInfo.is_mobile) {
        deviceType = "mobile";
      } else if (deviceInfo.is_desktop) {
        deviceType = "desktop";
      } else {
        deviceType = "unknown";
      }
    }

    const clientType =
      deviceInfo.client_type || (browser === "OkHttp" ? "app" : "web");

    const appVersion = deviceInfo.app_version || "";
    const timezone = deviceInfo.timezone || "";

    return {
      browser,
      browserVersion,
      os,
      osVersion,
      brand,
      model,
      deviceType,
      clientType,
      appVersion,
      timezone,
    };
  };

  const capitalize = (value = "") => {
    if (!value) return "";
    return value.charAt(0).toUpperCase() + value.slice(1);
  };

  const getBrowserText = (info) => {
    if (info.clientType === "app") {
      return "Mobile App";
    }

    if (info.browserVersion) {
      return `${info.browser} ${info.browserVersion}`;
    }

    return info.browser;
  };

  const getOSDeviceText = (info) => {
    const osText = info.osVersion ? `${info.os} ${info.osVersion}` : info.os;

    const deviceText = capitalize(info.deviceType);

    return [osText, deviceText].filter(Boolean).join(" • ");
  };

  const getModelText = (info) => {
    const values = [];

    if (info.brand) {
      values.push(info.brand);
    }

    if (info.model && info.model.toLowerCase() !== info.brand?.toLowerCase()) {
      values.push(info.model);
    }

    return values.join(" ");
  };

  const getAdditionalDeviceText = (info) => {
    const values = [];

    const modelText = getModelText(info);

    if (modelText) {
      values.push(modelText);
    }

    if (info.clientType) {
      values.push(info.clientType === "app" ? "Mobile App" : "Web");
    }

    if (info.appVersion) {
      values.push(`App v${info.appVersion}`);
    }

    return values.join(" • ");
  };

  /*
  |--------------------------------------------------------------------------
  | ICONS
  |--------------------------------------------------------------------------
  */
  const getBrowserIcon = (browser = "", clientType = "") => {
    if (clientType === "app") {
      return <FaMobileAlt />;
    }

    const value = browser.toLowerCase();

    if (value.includes("edge")) {
      return <FaEdge />;
    }

    if (value.includes("chrome")) {
      return <FaChrome />;
    }

    if (value.includes("firefox")) {
      return <FaFirefox />;
    }

    if (value.includes("safari")) {
      return <FaSafari />;
    }

    return <FaGlobe />;
  };

  const getDeviceIcon = (info) => {
    const os = info.os?.toLowerCase() || "";
    const deviceType = info.deviceType?.toLowerCase() || "";

    if (os.includes("windows")) {
      return <FaWindows />;
    }

    if (os.includes("android")) {
      return <FaAndroid />;
    }

    if (
      os.includes("ios") ||
      os.includes("iphone") ||
      os.includes("ipad") ||
      os.includes("mac")
    ) {
      return <FaApple />;
    }

    if (deviceType === "tablet") {
      return <FaTabletAlt />;
    }

    if (deviceType === "mobile") {
      return <FaMobileAlt />;
    }

    return <FaLaptop />;
  };

  /*
  |--------------------------------------------------------------------------
  | FETCH SESSIONS
  |--------------------------------------------------------------------------
  */
  const fetchSessions = useCallback(async () => {
    if (!access_token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await userServices.getSessions({ page, limit }, access_token);

      if (res.success) {
        setSessions(res.data?.data || []);
        setTotalPages(res.data?.total_pages || 1);
      } else {
        setSessions([]);
        setError(res.error || "Failed to load sessions");
      }
    } catch (error) {
      console.error("Fetch sessions error:", error);
      setSessions([]);
      setError("Failed to load sessions");
    } finally {
      setLoading(false);
    }
  }, [access_token, page, limit]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  /*
  |--------------------------------------------------------------------------
  | LOGOUT HANDLERS
  |--------------------------------------------------------------------------
  */
  const handleLogout = async (id) => {
    try {
      const res = await userServices.logoutSession(id, access_token);

      if (res.success) {
        toast.success("Session logged out successfully");
        fetchSessions();
      } else {
        toast.error(res.error || "Failed to logout session");
      }
    } catch (error) {
      console.error("Logout session error:", error);
      toast.error("Failed to logout session");
    }
  };

  const handleLogoutAll = async () => {
    try {
      const res = await userServices.logoutAllSessions(access_token);

      if (res?.success === false) {
        toast.error(res.error || "Failed to logout all sessions");
        return;
      }

      toast.success("All other sessions logged out successfully");
      fetchSessions();
    } catch (error) {
      console.error("Logout all sessions error:", error);
      toast.error("Failed to logout all sessions");
    }
  };

  /*
  |--------------------------------------------------------------------------
  | HELPERS
  |--------------------------------------------------------------------------
  */
  const parseApiDate = (date) => {
    if (!date) return null;

    // API date is "YYYY-MM-DD HH:mm:ss".
    // Convert it into a format consistently understood by browsers.
    const normalizedDate = date.includes("T") ? date : date.replace(" ", "T");

    const parsedDate = new Date(normalizedDate);

    return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
  };

  const isActive = (expiresAt) => {
    const expiryDate = parseApiDate(expiresAt);

    return expiryDate ? expiryDate.getTime() > Date.now() : false;
  };

  const formatDate = (date) => {
    const parsedDate = parseApiDate(date);

    if (!parsedDate) {
      return "-";
    }

    return parsedDate.toLocaleString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  return (
    <Flex direction="column" gap="2">
      {/* HEADER */}
      <Flex justify="between" align="center">
        <Text size="2" weight="bold">
          Active Sessions
        </Text>

        <Button
          size="1"
          color="red"
          onClick={handleLogoutAll}
          disabled={loading}
        >
          Logout other devices
        </Button>
      </Flex>

      {/* LOADING */}
      {loading && (
        <Flex justify="center" py="3">
          <Spinner size="2" />
        </Flex>
      )}

      {/* ERROR */}
      {error && (
        <Text color="red" size="1">
          {error}
        </Text>
      )}

      {/* EMPTY STATE */}
      {!loading && !error && sessions.length === 0 && (
        <Card>
          <Flex justify="center" py="3">
            <Text size="2" color="gray">
              No sessions found
            </Text>
          </Flex>
        </Card>
      )}

      {!loading && !error && sessions.length > 0 && (
        <>
          {/* DESKTOP */}
          <div className="hidden md:block">
            <Table.Root size="1">
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeaderCell>Device</Table.ColumnHeaderCell>

                  <Table.ColumnHeaderCell>IP</Table.ColumnHeaderCell>

                  <Table.ColumnHeaderCell>Status</Table.ColumnHeaderCell>

                  <Table.ColumnHeaderCell>Login At</Table.ColumnHeaderCell>

                  <Table.ColumnHeaderCell />
                </Table.Row>
              </Table.Header>

              <Table.Body>
                {sessions.map((session) => {
                  const info = getSessionDeviceInfo(session);

                  const active = isActive(session.expires_at);

                  const additionalText = getAdditionalDeviceText(info);

                  return (
                    <Table.Row key={session.id}>
                      <Table.Cell>
                        <Flex align="start" gap="2">
                          <Text size="3">{getBrowserIcon(info.browser, info.clientType)}</Text>

                          <Flex direction="column" gap="1">
                            <Text size="2" weight="medium">
                              {getBrowserText(info)}
                            </Text>

                            <Flex align="center" gap="1">
                              {getDeviceIcon(info)}

                              <Text size="1" color="gray">
                                {getOSDeviceText(info)}
                              </Text>
                            </Flex>

                            {additionalText && (
                              <Text size="1" color="gray">
                                {additionalText}
                              </Text>
                            )}
                          </Flex>
                        </Flex>
                      </Table.Cell>

                      <Table.Cell>
                        <Text size="1">{session.ip_address || "-"}</Text>
                      </Table.Cell>

                      <Table.Cell>
                        <Badge color={active ? "green" : "red"}>
                          {active ? "Active" : "Expired"}
                        </Badge>
                      </Table.Cell>

                      <Table.Cell>
                        <Text size="1">{formatDate(session.created_at)}</Text>
                      </Table.Cell>

                      <Table.Cell align="right">
                        {active &&
                          (session.is_current ? (
                            <Text color="green" size="1" weight="medium">
                              🟢 This Device
                            </Text>
                          ) : (
                            <Button
                              size="1"
                              color="red"
                              variant="soft"
                              onClick={() => handleLogout(session.id)}
                            >
                              Logout
                            </Button>
                          ))}
                      </Table.Cell>
                    </Table.Row>
                  );
                })}
              </Table.Body>
            </Table.Root>
          </div>

          {/* MOBILE */}
          <div className="block md:hidden">
            <div className="grid grid-cols-1 gap-2">
              {sessions.map((session) => {
                const info = getSessionDeviceInfo(session);

                const active = isActive(session.expires_at);

                const additionalText = getAdditionalDeviceText(info);

                return (
                  <div key={session.id}>
                    <Card>
                      <Flex direction="column" gap="1">
                        <Flex justify="between" align="center">
                          <Flex align="center" gap="2">
                            {getBrowserIcon(info.browser, info.clientType)}

                            <Text size="2" weight="medium">
                              {getBrowserText(info)}
                            </Text>
                          </Flex>

                          <Badge color={active ? "green" : "red"}>
                            {active ? "Active" : "Expired"}
                          </Badge>
                        </Flex>

                        <Flex align="center" gap="1">
                          {getDeviceIcon(info)}

                          <Text size="1" color="gray">
                            {getOSDeviceText(info)}
                          </Text>
                        </Flex>

                        {additionalText && (
                          <Text size="1" color="gray">
                            {additionalText}
                          </Text>
                        )}

                        <Text size="1">IP: {session.ip_address || "-"}</Text>

                        <Text size="1">
                          Login At: {formatDate(session.created_at)}
                        </Text>

                        {active &&
                          (session.is_current ? (
                            <Text color="green" size="1" weight="medium">
                              🟢 This Device
                            </Text>
                          ) : (
                            <Button
                              size="1"
                              color="red"
                              variant="soft"
                              onClick={() => handleLogout(session.id)}
                            >
                              Logout
                            </Button>
                          ))}
                      </Flex>
                    </Card>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* PAGINATION */}
      {!loading && !error && totalPages > 1 && (
        <Flex justify="between" align="center" mt="2">
          <Button
            size="1"
            variant="soft"
            disabled={page <= 1}
            onClick={() =>
              setPage((currentPage) => Math.max(1, currentPage - 1))
            }
          >
            Prev
          </Button>

          <Text size="1">
            {page} / {totalPages}
          </Text>

          <Button
            size="1"
            variant="soft"
            disabled={page >= totalPages}
            onClick={() =>
              setPage((currentPage) => Math.min(totalPages, currentPage + 1))
            }
          >
            Next
          </Button>
        </Flex>
      )}
    </Flex>
  );
};

export default SessionsPage;
