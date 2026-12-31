"use client";

import React, { useState } from "react";
import { Button, Callout, Flex, IconButton, Text, TextField } from "@radix-ui/themes";
import { Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";

const SUBMIT_LABEL = {
  login: "Login",
  forgot: "Send reset code",
  reset: "Reset password",
  verify: "Verify email",
};

const Field = ({ label, children }) => (
  <label>
    <Text as="div" size="2" weight="medium" mb="1">{label}</Text>
    {children}
  </label>
);

// Modes: login → (verify, when the email is unverified) and forgot → reset
export default function AuthForm() {
  const { login, sendOTP, verifyOTP, forgotPassword, updatePassword } = useAuth();

  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const switchMode = (next) => {
    setMode(next);
    setError("");
    setOtp("");
    // The login password is kept while verifying, to log in right after
    if (next !== "verify") setPassword("");
  };

  const actions = {
    async login() {
      const res = await login(email.trim(), password);
      if (res.success) return; // LoginPageLayout redirects
      if (res.code === 403) {
        const sent = await sendOTP(email.trim());
        switchMode("verify");
        if (sent.success) toast.success("Your email is not verified. We sent you a code.");
        else setError(sent.error);
        return;
      }
      setError(res.error);
    },
    async verify() {
      const res = await verifyOTP(email.trim(), otp.trim());
      if (!res.success) return setError(res.error);
      toast.success("Email verified");
      await actions.login();
    },
    async forgot() {
      const res = await forgotPassword(email.trim());
      if (!res.success) return setError(res.error);
      toast.success("Reset code sent to your email");
      switchMode("reset");
    },
    async reset() {
      if (password.length < 6) return setError("Password must be at least 6 characters.");
      const res = await updatePassword(email.trim(), password, "", otp.trim());
      if (!res.success) return setError(res.error);
      toast.success("Password updated. Please log in.");
      switchMode("login");
    },
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    await actions[mode]();
    setBusy(false);
  };

  const needsOtp = mode === "verify" || mode === "reset";
  const needsPassword = mode === "login" || mode === "reset";

  return (
    <form onSubmit={submit}>
      <Flex direction="column" gap="3">
        {error && (
          <Callout.Root color="red" size="1" role="alert">
            <Callout.Text>{error}</Callout.Text>
          </Callout.Root>
        )}

        <Field label="Email">
          <TextField.Root
            type="email"
            required
            autoComplete="username"
            value={email}
            readOnly={needsOtp}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>

        {needsOtp && (
          <Field label="Code from the email">
            <TextField.Root
              required
              inputMode="numeric"
              autoComplete="one-time-code"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
            />
          </Field>
        )}

        {needsPassword && (
          <Field label={mode === "reset" ? "New password" : "Password"}>
            <TextField.Root
              type={showPassword ? "text" : "password"}
              required
              autoComplete={mode === "reset" ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            >
              <TextField.Slot side="right">
                <IconButton
                  type="button"
                  size="1"
                  variant="ghost"
                  color="gray"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </IconButton>
              </TextField.Slot>
            </TextField.Root>
          </Field>
        )}

        <Button type="submit" size="3" loading={busy}>{SUBMIT_LABEL[mode]}</Button>

        <Button
          type="button"
          variant="ghost"
          size="2"
          disabled={busy}
          onClick={() => switchMode(mode === "login" ? "forgot" : "login")}
        >
          {mode === "login" ? "Forgot password?" : "Back to login"}
        </Button>
      </Flex>
    </form>
  );
}
