import tokenManager from "@/lib/api/tokenManager";

// Every response has { status, message }; a 2xx with status:false is still a failure.
export const isOk = (res) => !!res?.success && res?.data?.status !== false;

export const messageOf = (res, fallback = "Something went wrong") =>
  res?.data?.message || res?.error || fallback;

/**
 * Merge changes into the stored user so the header / nav (AuthContext)
 * update immediately.
 */
export const syncAuthUser = (patch) => {
  const current = tokenManager.getUser();
  if (!current) return;
  tokenManager.setUser({ ...current, ...patch });
};

// Same rule as the server: 3–30 chars, a-z 0-9 . _, starts with a letter/number
export const USERNAME_REGEX = /^[a-z0-9][a-z0-9._]{2,29}$/;

export const USERNAME_RULE =
  "3–30 characters: lowercase letters, numbers, . and _, starting with a letter or number.";

// Server lowercases and trims; mirror it while typing
export const normalizeUsername = (value) => value.toLowerCase().replace(/\s+/g, "");
