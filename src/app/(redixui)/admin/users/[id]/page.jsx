/* eslint-disable react-hooks/set-state-in-effect -- data is loaded in effects */
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  AlertDialog,
  Avatar,
  Badge,
  Box,
  Button,
  Callout,
  Card,
  Flex,
  Select,
  Separator,
  Spinner,
  Switch,
  Text,
  TextField,
} from "@radix-ui/themes";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import useAdminAccess from "@/lib/hooks/useAdminAccess";
import userServices from "@/lib/services/userServices";
import {
  Field,
  PERSONAL_FIELDS,
  Section,
  diffFields,
  toDateInput,
} from "@/components/profile/FormSection";
import { USERNAME_REGEX, USERNAME_RULE, normalizeUsername } from "@/components/profile/profileHelpers";
import accessConfig, { WEBSITE_KEYS, WEBSITE_SECTION_KEYS } from "./accessConfig";

const TEXT_FIELDS = ["name", "username", "email", ...PERSONAL_FIELDS.map((f) => f.name)];

const parseAccess = (access) => {
  if (!access) return {};
  if (typeof access !== "string") return access;
  try {
    return JSON.parse(access) || {};
  } catch {
    return {};
  }
};

// Only the enabled keys, so {} and { x: false } compare equal
const enabledKeys = (access) => Object.keys(access || {}).filter((k) => access[k]).sort().join();

export default function UserPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user: me, access_token } = useAuth();
  const can = useAdminAccess();

  const [saved, setSaved] = useState(null);
  const [form, setForm] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    if (!access_token) return;
    const res = await userServices.getUsers({ id }, access_token);
    const found = res.data?.data?.[0];
    if (!res.success || !found) {
      setError(res.success ? "User not found." : res.error);
      return;
    }
    const user = { ...found, access: parseAccess(found.access), is_verified: Number(found.is_verified) ? 1 : 0 };
    setSaved(user);
    setForm(user);
  }, [id, access_token]);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <Text as="p" color="red" align="center" mt="6">{error}</Text>;
  if (!saved) {
    return (
      <Flex justify="center" align="center" gap="2" py="6">
        <Spinner size="3" /> <Text color="gray">Loading user...</Text>
      </Flex>
    );
  }

  const isSuperAdmin = me?.role === "superadmin";
  const isSelf = Number(me?.id) === Number(saved.id);
  // Only a super admin may edit a super admin
  const canEdit = can("users-edit") && (isSuperAdmin || saved.role !== "superadmin");
  const canDelete = can("users-delete") && !isSelf && (isSuperAdmin || saved.role !== "superadmin");

  const changes = diffFields(TEXT_FIELDS, form, saved);
  if (form.is_verified !== saved.is_verified) changes.is_verified = form.is_verified;
  if (form.role !== saved.role) changes.role = form.role;
  if (enabledKeys(form.access) !== enabledKeys(saved.access)) changes.access = form.access;

  const errors = {
    name: changes.name === "" ? "Name is required." : "",
    username: "username" in changes && !USERNAME_REGEX.test(changes.username) ? USERNAME_RULE : "",
    email: "email" in changes && !/^\S+@\S+\.\S+$/.test(changes.email) ? "Enter a valid email address." : "",
  };
  const hasChanges = Object.keys(changes).length > 0;
  const hasErrors = Object.values(errors).some(Boolean);
  const missingWebsite =
    WEBSITE_SECTION_KEYS.some((k) => form.access?.[k]) && !WEBSITE_KEYS.some((k) => form.access?.[k]);

  const set = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));
  const setRole = (role) =>
    setForm((prev) => ({ ...prev, role, access: role === "user" || role === "volunteer" ? {} : prev.access }));
  const setAccess = (keys, value) =>
    setForm((prev) => ({
      ...prev,
      access: { ...prev.access, ...Object.fromEntries(keys.map((k) => [k, value])) },
    }));

  const save = async () => {
    setSaving(true);
    const res = await userServices.updateUser({ id: saved.id, ...changes }, access_token);
    setSaving(false);
    if (!res.success) return toast.error(res.error);
    toast.success("User updated");
    load();
  };

  const remove = async () => {
    setDeleting(true);
    const res = await userServices.deleteUser({ id: saved.id }, access_token);
    setDeleting(false);
    if (!res.success) return toast.error(res.error);
    toast.success("User deleted");
    router.push("/admin/users");
  };

  const textField = (name, label, props = {}) => (
    <Field key={name} label={label} error={errors[name]}>
      <TextField.Root
        aria-label={label}
        disabled={!canEdit}
        color={errors[name] ? "red" : undefined}
        value={props.type === "date" ? toDateInput(form[name]) : form[name] || ""}
        onChange={(e) => set(name, name === "username" ? normalizeUsername(e.target.value) : e.target.value)}
        {...props}
      />
    </Field>
  );

  return (
    <Flex direction="column" gap="4" py="2" pb="9">
      <Flex gap="3" align="center" justify="between" wrap="wrap">
        <Flex gap="3" align="center" minWidth="0">
          <Avatar src={saved.avatar || undefined} fallback={saved.name?.[0]?.toUpperCase() || "?"} radius="full" size="5" />
          <Box minWidth="0">
            <Flex align="center" gap="2">
              <Text size="4" weight="bold" truncate>{saved.name}</Text>
              <Badge color={saved.is_verified ? "green" : "red"}>{saved.is_verified ? "Verified" : "Not verified"}</Badge>
            </Flex>
            <Text as="div" size="1" color="gray" truncate>
              {saved.email} · {saved.role}
              {saved.created_at ? ` · Joined ${String(saved.created_at).slice(0, 10)}` : ""}
            </Text>
          </Box>
        </Flex>
        {canDelete && (
          <Button color="red" variant="soft" onClick={() => setConfirmDelete(true)}>Delete user</Button>
        )}
      </Flex>
      <Separator size="4" />

      <Section title="Account" description="Login identity. The user must be verified to log in.">
        {textField("name", "Name")}
        {textField("username", "Username")}
        {textField("email", "Email", { type: "email" })}
        <Field label="Verified">
          <Flex align="center" gap="2" mt="1">
            <Switch
              aria-label="Verified"
              disabled={!canEdit}
              checked={form.is_verified === 1}
              onCheckedChange={(v) => set("is_verified", v ? 1 : 0)}
            />
            <Text size="2">{form.is_verified ? "Verified" : "Not verified"}</Text>
          </Flex>
        </Field>
      </Section>
      <Separator size="4" />

      <Section title="Personal details" description="Contact details and address">
        {PERSONAL_FIELDS.map(({ name, label, type }) => textField(name, label, { type }))}
      </Section>
      <Separator size="4" />

      <Section title="Role" description="Users and volunteers have no admin access. Super admins can do everything.">
        <Field label="Role" hint={isSelf ? "You cannot change your own role." : ""}>
          <Select.Root value={form.role || "user"} onValueChange={setRole} disabled={!canEdit || isSelf}>
            <Select.Trigger style={{ width: "100%" }} aria-label="Role" />
            <Select.Content position="popper">
              <Select.Item value="user">User</Select.Item>
              <Select.Item value="volunteer">Volunteer</Select.Item>
              <Select.Item value="admin">Admin</Select.Item>
              {(isSuperAdmin || saved.role === "superadmin") && (
                <Select.Item value="superadmin">Super Admin</Select.Item>
              )}
            </Select.Content>
          </Select.Root>
        </Field>
      </Section>

      {form.role === "admin" && (
        <>
          <Separator size="4" />
          <Text size="2" weight="bold">Access permissions</Text>
          {missingWebsite && (
            <Callout.Root color="amber" size="1" role="alert">
              <Callout.Text>Events and gallery will not open until you also choose at least one website.</Callout.Text>
            </Callout.Root>
          )}
          <div className="permission-grid">
            {accessConfig.map(({ group, hint, keys, labels }) => {
              const allOn = keys.every((k) => form.access?.[k]);
              return (
                <Card key={group} className="permission-card">
                  <Flex justify="between" align="center" mb="1">
                    <Text size="2" weight="bold">{group}</Text>
                    <Button size="1" variant="ghost" disabled={!canEdit} onClick={() => setAccess(keys, !allOn)}>
                      {allOn ? "None" : "All"}
                    </Button>
                  </Flex>
                  <Text as="div" size="1" color="gray" mb="3">{hint}</Text>
                  {keys.map((key) => (
                    <Text as="label" size="1" key={key} mb="2" style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <Switch
                        size="1"
                        disabled={!canEdit}
                        checked={Boolean(form.access?.[key])}
                        onCheckedChange={(v) => setAccess([key], v)}
                      />
                      {labels?.[key] || key}
                    </Text>
                  ))}
                </Card>
              );
            })}
          </div>
        </>
      )}

      {canEdit && hasChanges && (
        <Flex gap="2" align="center" style={{ position: "fixed", bottom: 25, right: 25, zIndex: 30 }}>
          <Button size="3" variant="surface" color="gray" onClick={() => setForm(saved)} disabled={saving}>Discard</Button>
          <Button size="3" onClick={save} loading={saving} disabled={hasErrors}>Save changes</Button>
        </Flex>
      )}

      <AlertDialog.Root open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialog.Content maxWidth="420px">
          <AlertDialog.Title>Delete user</AlertDialog.Title>
          <AlertDialog.Description size="2">
            Delete <strong>{saved.name}</strong>? All events this user created are deleted too. This cannot be undone.
          </AlertDialog.Description>
          <Flex gap="2" mt="4" justify="end">
            <AlertDialog.Cancel><Button variant="soft" color="gray">Cancel</Button></AlertDialog.Cancel>
            <Button color="red" onClick={remove} loading={deleting}>Delete</Button>
          </Flex>
        </AlertDialog.Content>
      </AlertDialog.Root>
    </Flex>
  );
}
