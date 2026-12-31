// lib/api/AuthServices.js
import { conf } from "@/lib/conf";
import tokenManager from "./tokenManager";
import apiRequest from "./apiRequest";
import getDeviceHeaders from "./deviceHeaders";

const AuthServices = {
  // =========================
  // LOGIN
  // =========================
  async login(email, password) {
    try {
      const deviceHeaders = await getDeviceHeaders();
      const response = await fetch(`${conf.apiBaseURL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...deviceHeaders,
        },
        body: JSON.stringify({
          email,
          password,
        }),
        credentials: "include",
      });
      const data = await response.json();
      if (response.ok) {
        tokenManager.setTokens(data.access_token, data.refresh_token);
        return {
          success: true,
          code: response.status,
          data,
        };
      }
      return {
        success: false,
        code: response.status,
        error: data.message || "Login failed",
      };
    } catch (error) {
      return {
        success: false,
        code: 0,
        error: error.message,
      };
    }
  },

  // =========================
  // REGISTER
  // =========================
  async register(name, email, password) {
    const res = await apiRequest("POST", `${conf.apiBaseURL}/auth/register`, { name, email, password });
    return res.success
      ? { success: true, code: res.status, data: res.data }
      : { success: false, code: res.status, error: res.error || "Registration failed" };
  },

  // =========================
  // SEND OTP
  // =========================
  async sendOTP(email) {
    try {
      const response = await fetch(`${conf.apiBaseURL}/auth/send-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
        }),
      });
      const text = await response.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        data = {
          message: text,
        };
      }
      if (response.ok) {
        return {
          success: true,
          code: response.status,
          data,
        };
      }
      return {
        success: false,
        code: response.status,
        error: data.message || "Failed to send OTP",
      };
    } catch (error) {
      return {
        success: false,
        code: 0,
        error: error.message,
      };
    }
  },

  // =========================
  // VERIFY OTP
  // =========================
  async verifyOTP(email, otp) {
    try {
      const response = await fetch(`${conf.apiBaseURL}/auth/verify-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          otp,
        }),
      });
      const data = await response.json();
      if (response.ok) {
        return {
          success: true,
          code: response.status,
          data,
        };
      }
      return {
        success: false,
        code: response.status,
        error: data.message || "OTP Verification failed",
      };
    } catch (error) {
      return {
        success: false,
        code: 0,
        error: error.message,
      };
    }
  },

  // =========================
  // FORGOT PASSWORD
  // =========================
  async forgotPassword(email) {
    try {
      const response = await fetch(`${conf.apiBaseURL}/auth/forgot-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
        }),
      });
      const data = await response.json();
      if (response.ok) {
        return {
          success: true,
          code: response.status,
          data,
        };
      }
      return {
        success: false,
        code: response.status,
        error: data.message || "Forgot password failed",
      };
    } catch (error) {
      return {
        success: false,
        code: 0,
        error: error.message,
      };
    }
  },

  // =========================
  // UPDATE PASSWORD
  // =========================
  async updatePassword(email, new_password, current_password = "", otp = "") {
    try {
      const response = await fetch(`${conf.apiBaseURL}/auth/update-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          new_password,
          current_password,
          otp,
        }),
      });
      const data = await response.json();
      if (response.ok) {
        return {
          success: true,
          code: response.status,
          data,
        };
      }
      return {
        success: false,
        code: response.status,
        error: data.message || "Password update failed",
      };
    } catch (error) {
      return {
        success: false,
        code: 0,
        error: error.message,
      };
    }
  },

  // =========================
  // LOGOUT
  // =========================
  async logout(accessToken) {
    try {
      const response = await apiRequest(
        "POST",
        `${conf.apiBaseURL}/auth/logout`,
        null,
        accessToken,
      );

      // 401 = the session is already gone on the server, so the user is
      // effectively logged out; treat it as success.
      if (response.success || response.status === 401) {
        return {
          success: true,
          code: response.status,
          data: response.data,
        };
      }
      return {
        success: false,
        code: response.status,
        error: response.error || "Logout failed",
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        code: 0,
        error: error.message,
      };
    } finally {
      // Always end the local session: even if the server call failed
      // (401, network, 5xx) the user asked to log out.
      tokenManager.clear();
    }
  },
};

export default AuthServices;
