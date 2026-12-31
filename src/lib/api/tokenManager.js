let accessToken = null;
let refreshToken = null;
let user = null;

// Auth-looking cookies readable from JS (non-HttpOnly) for this site.
// HttpOnly cookies set by the API domain can only be cleared by the API.
const AUTH_COOKIE = /(token|auth|session|jwt|user)/i;

function clearAuthCookies() {
  if (typeof document === "undefined") return;

  const host = window.location.hostname;
  const parts = host.split(".");
  // host itself + every parent domain (e.g. www.the website, .the website)
  const domains = [""];
  for (let i = 0; i < parts.length - 1; i++) {
    domains.push(`; domain=.${parts.slice(i).join(".")}`);
  }

  document.cookie.split(";").forEach((pair) => {
    const name = pair.split("=")[0].trim();
    if (!name || !AUTH_COOKIE.test(name)) return;
    domains.forEach((domain) => {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
    });
  });
}

let listeners = [];

const tokenManager = {
  // =========================
  // SET TOKENS
  // =========================
  setTokens(access, refresh) {
    accessToken = access;
    refreshToken = refresh;

    if (access) {
      localStorage.setItem("access_token", access);
    } else {
      localStorage.removeItem("access_token");
    }

    if (refresh) {
      localStorage.setItem("refresh_token", refresh);
    } else {
      localStorage.removeItem("refresh_token");
    }

    this.notify();
  },

  // =========================
  // GET ACCESS TOKEN
  // =========================
  getAccessToken() {
    if (!accessToken) {
      accessToken = localStorage.getItem("access_token");
    }

    return accessToken;
  },

  // =========================
  // GET REFRESH TOKEN
  // =========================
  getRefreshToken() {
    if (!refreshToken) {
      refreshToken = localStorage.getItem("refresh_token");
    }

    return refreshToken;
  },

  // =========================
  // SET USER
  // =========================
  setUser(newUser) {
    user = newUser;

    if (newUser) {
      localStorage.setItem("user", JSON.stringify(newUser));
    } else {
      localStorage.removeItem("user");
    }

    this.notify();
  },

  // =========================
  // GET USER
  // =========================
  getUser() {
    if (user) {
      return user;
    }

    const savedUser = localStorage.getItem("user");

    if (!savedUser || savedUser === "undefined") {
      return null;
    }

    try {
      user = JSON.parse(savedUser);
      return user;
    } catch (error) {
      console.error("Failed to parse saved user:", error);
      return null;
    }
  },

  // =========================
  // CLEAR EVERYTHING
  // =========================
  clear() {
    accessToken = null;
    refreshToken = null;
    user = null;

    try {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      localStorage.removeItem("user");
    } catch (error) {
      console.error("Failed to clear stored session:", error);
    }

    try {
      clearAuthCookies();
    } catch (error) {
      console.error("Failed to clear auth cookies:", error);
    }

    this.notify();
  },

  // =========================
  // NOTIFY LISTENERS
  // =========================
  notify() {
    listeners.forEach((cb) =>
      cb({
        accessToken,
        refreshToken,
        user,
        loggedOut: !accessToken,
      }),
    );
  },

  // =========================
  // SUBSCRIBE
  // =========================
  subscribe(cb) {
    listeners.push(cb);

    return () => {
      listeners = listeners.filter((x) => x !== cb);
    };
  },
};

export default tokenManager;
