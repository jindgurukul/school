/* eslint-disable react-hooks/set-state-in-effect -- data is loaded in effects */
"use client";

import tokenManager from "@/lib/api/tokenManager";
import AuthServices from "@/lib/api/AuthServices";

import React, {
  useState,
  useContext,
  createContext,
  useEffect,
  useCallback,
} from "react";

// =========================
// AUTH CONTEXT
// =========================

const AuthContext = createContext({
  user: null,
  access_token: null,
  refresh_token: null,
  isAuthenticated: false,
  loading: true,
  initializing: true,

  login: () => {},
  register: () => {},
  logout: () => {},
  sendOTP: () => {},
  verifyOTP: () => {},
  forgotPassword: () => {},
  updatePassword: () => {},
});

// =========================
// CUSTOM HOOK
// =========================

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

// =========================
// AUTH PROVIDER
// =========================

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [access_token, setaccess_token] = useState(null);
  const [refresh_token, setrefresh_token] = useState(null);
  // loading: true during the session check AND while an auth action
  // (login, OTP, ...) runs. initializing: only the one-time session check;
  // route guards must use this, so an action never blanks the page.
  const [loading, setLoading] = useState(true);
  const [initializing, setInitializing] = useState(true);

  // =========================
  // LOGIN
  // =========================

  const login = useCallback(async (email, password) => {
    setLoading(true);
    try {
      const result = await AuthServices.login(email, password);
      if (!result.success) {
        return result;
      }

      const data = result.data;
      if (!data.access_token) {
        return {
          success: false,
          code: result.code,
          error: "Login failed: No access token received.",
        };
      }

      // Update React state
      setaccess_token(data.access_token);
      setrefresh_token(data.refresh_token);
      setUser(data.user);

      // Update tokenManager + localStorage
      tokenManager.setTokens(data.access_token, data.refresh_token);
      tokenManager.setUser(data.user);
      return {
        success: true,
        code: result.code,
        user: data.user,
      };
    } finally {
      setLoading(false);
    }
  }, []);

  // =========================
  // REGISTER (the email must then be verified before login)
  // =========================

  const register = useCallback(async (name, email, password) => {
    setLoading(true);
    try {
      return await AuthServices.register(name, email, password);
    } finally {
      setLoading(false);
    }
  }, []);

  // =========================
  // LOGOUT
  // =========================

  const logout = useCallback(async () => {
    const result = await AuthServices.logout(access_token);

    return result;
  }, [access_token]);

  // =========================
  // SEND OTP
  // =========================

  const sendOTP = useCallback(async (email) => {
    setLoading(true);

    try {
      return await AuthServices.sendOTP(email);
    } finally {
      setLoading(false);
    }
  }, []);

  // =========================
  // VERIFY OTP
  // =========================

  const verifyOTP = useCallback(async (email, otp) => {
    setLoading(true);

    try {
      const result = await AuthServices.verifyOTP(email, otp);

      if (result.success) {
        return {
          success: true,
          code: result.code,
          message: "OTP verified",
        };
      }

      return result;
    } finally {
      setLoading(false);
    }
  }, []);

  // =========================
  // FORGOT PASSWORD
  // =========================

  const forgotPassword = useCallback(async (email) => {
    setLoading(true);
    try {
      return await AuthServices.forgotPassword(email);
    } finally {
      setLoading(false);
    }
  }, []);

  // =========================
  // UPDATE PASSWORD
  // =========================

  const updatePassword = useCallback(
    async (email, new_password, current_password, otp) => {
      setLoading(true);
      try {
        return await AuthServices.updatePassword(
          email,
          new_password,
          current_password,
          otp,
        );
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  // =========================
  // LOAD SESSION
  // =========================

  useEffect(() => {
    // Always finish the check, even if storage access throws
    // (blocked storage / some private modes), or the app stays on
    // "Checking authentication..." forever.
    try {
      const savedAccessToken = tokenManager.getAccessToken();
      const savedRefreshToken = tokenManager.getRefreshToken();
      const savedUser = tokenManager.getUser();
      if (savedAccessToken && savedRefreshToken && savedUser) {
        setaccess_token(savedAccessToken);
        setrefresh_token(savedRefreshToken);
        setUser(savedUser);
      }
    } catch (error) {
      console.error("Failed to restore session:", error);
    } finally {
      setInitializing(false);
      setLoading(false);
    }
  }, []);

  // =========================
  // TOKEN MANAGER LISTENER
  // =========================

  useEffect(() => {
    const unsubscribe = tokenManager.subscribe(
      ({ accessToken, refreshToken, user: managedUser, loggedOut }) => {
        setaccess_token(accessToken);
        setrefresh_token(refreshToken);
        setUser(managedUser);
        if (loggedOut) {
          setUser(null);
        }
      },
    );

    return unsubscribe;
  }, []);

  // =========================
  // CONTEXT VALUE
  // =========================

  const value = {
    user,
    access_token,
    refresh_token,
    isAuthenticated: !!user,
    loading,
    initializing,
    login,
    register,
    logout,
    sendOTP,
    verifyOTP,
    forgotPassword,
    updatePassword,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
