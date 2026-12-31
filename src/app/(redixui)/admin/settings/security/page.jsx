"use client";

import React, { useState } from "react";
import { Button, Callout, Card, Flex, Grid, Text, TextField } from "@radix-ui/themes";
import toast from "react-hot-toast";
import SessionsPage from "@/components/login/SessionsPage";
import { useAuth } from "@/context/AuthContext";

const EMPTY = { current: "", next: "", confirm: "" };
const FIELDS = [
  ["current", "Current password", "current-password"],
  ["next", "New password", "new-password"],
  ["confirm", "Confirm new password", "new-password"],
];

export default function SecurityPage() {
  const { user, updatePassword } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (form.next.length < 6) return setError("Password must be at least 6 characters.");
    if (form.next !== form.confirm) return setError("Passwords do not match.");
    setError("");
    setSaving(true);
    // Checks the current password and stores the new one hashed
    const res = await updatePassword(user.email, form.next, form.current);
    setSaving(false);
    if (!res.success) return setError(res.error);
    toast.success("Password updated");
    setForm(EMPTY);
  };

  return (
    <Grid columns={{ initial: "1", lg: "1fr 2fr" }} gap="3" align="start">
      <Card>
        <Text as="div" size="2" weight="bold" mb="3">Change password</Text>
        <form onSubmit={submit}>
          <Flex direction="column" gap="3">
            {error && (
              <Callout.Root color="red" size="1" role="alert"><Callout.Text>{error}</Callout.Text></Callout.Root>
            )}
            {FIELDS.map(([name, label, autoComplete]) => (
              <label key={name}>
                <Text as="div" size="1" color="gray" mb="1">{label}</Text>
                <TextField.Root
                  type="password"
                  required
                  autoComplete={autoComplete}
                  value={form[name]}
                  onChange={(e) => {
                    const { value } = e.target;
                    setForm((prev) => ({ ...prev, [name]: value }));
                  }}
                />
              </label>
            ))}
            <Button type="submit" loading={saving}>Update password</Button>
          </Flex>
        </form>
      </Card>
      <Card><SessionsPage /></Card>
    </Grid>
  );
}
