"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Callout, Card, Flex, Text, TextField } from "@radix-ui/themes";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import useAdminAccess from "@/lib/hooks/useAdminAccess";
import userServices from "@/lib/services/userServices";

const FIELDS = [
  ["name", "Name", "text", "off"],
  ["email", "Email", "email", "off"],
  ["password", "Password", "password", "new-password"],
];

export default function NewUserPage() {
  const router = useRouter();
  const { access_token } = useAuth();
  const can = useAdminAccess();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) return setError("Password must be at least 6 characters.");
    setError("");
    setSaving(true);
    const res = await userServices.createUser(
      { name: form.name.trim(), email: form.email.trim(), password: form.password },
      access_token,
    );
    setSaving(false);
    if (!res.success) return setError(res.error);
    toast.success("User created");
    router.push(can("users-view") && res.data.id ? `/admin/users/${res.data.id}` : "/admin");
  };

  if (!can("users-create")) {
    return <Text as="p" color="gray" align="center" mt="6">You do not have permission to add users.</Text>;
  }

  return (
    <Flex justify="center" p="4">
      <Card size="3" style={{ width: "100%", maxWidth: 420 }}>
        <Text as="div" size="4" weight="bold" align="center" mb="1">Create New User</Text>
        <Text as="div" size="1" color="gray" align="center" mb="4">
          New users start unverified, with no admin access. Set both on the next page.
        </Text>
        <form onSubmit={submit}>
          <Flex direction="column" gap="3">
            {error && (
              <Callout.Root color="red" size="1" role="alert"><Callout.Text>{error}</Callout.Text></Callout.Root>
            )}
            {FIELDS.map(([name, label, type, autoComplete]) => (
              <label key={name}>
                <Text as="div" size="2" weight="medium" mb="1">{label}</Text>
                <TextField.Root
                  type={type}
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
            <Button type="submit" loading={saving}>Create User</Button>
          </Flex>
        </form>
      </Card>
    </Flex>
  );
}
