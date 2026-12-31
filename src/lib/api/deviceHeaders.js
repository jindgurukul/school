export default async function getDeviceHeaders() {
  if (typeof window === "undefined") {
    return {
      "X-Client-Type": "web",
    };
  }

  const ua = navigator.userAgent || "";

  let browser = "Unknown";
  let os = "Unknown";
  let model = "";
  let osVersion = "";
  let platform = navigator.platform || "";

  // Browser
  if (ua.includes("Edg/")) {
    browser = "Edge";
  } else if (ua.includes("Firefox/")) {
    browser = "Firefox";
  } else if (ua.includes("Chrome/")) {
    browser = "Chrome";
  } else if (ua.includes("Safari/")) {
    browser = "Safari";
  }

  // OS
  if (ua.includes("Windows")) {
    os = "Windows";
  } else if (ua.includes("Android")) {
    os = "Android";
  } else if (/iPhone|iPad|iPod/.test(ua)) {
    os = "iOS";
  } else if (ua.includes("Macintosh")) {
    os = "macOS";
  } else if (ua.includes("Linux")) {
    os = "Linux";
  }

  let deviceType = /Mobi|Android|iPhone|iPod/i.test(ua) ? "mobile" : "desktop";

  if (/iPad|Tablet/i.test(ua)) {
    deviceType = "tablet";
  }

  // Chrome / Edge Client Hints
  try {
    if (navigator.userAgentData) {
      const data = await navigator.userAgentData.getHighEntropyValues([
        "platform",
        "platformVersion",
        "model",
        "architecture",
        "bitness",
      ]);

      platform = data.platform || platform;
      osVersion = data.platformVersion || "";
      model = data.model || "";
    }
  } catch (e) {
    // Ignore unsupported Client Hints
  }

  return {
    "X-Client-Type": "web",
    "X-Device-Type": deviceType,
    "X-Device-Model": model,
    "X-Device-OS": os,
    "X-Device-OS-Version": osVersion,
    "X-Device-Platform": platform,
    "X-Browser": browser,
    "X-Timezone": Intl.DateTimeFormat().resolvedOptions().timeZone || "",
  };
}
