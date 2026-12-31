"use client";

import React, { useEffect, useState } from "react";
import { Box, Button, Flex, Separator, Spinner, Text, TextField } from "@radix-ui/themes";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import userServices from "@/lib/services/userServices";
import AvatarEditor from "./AvatarEditor";
import UsernameField from "./UsernameField";
import { Field, PERSONAL_FIELDS, Section, diffFields, toDateInput } from "./FormSection";
import { syncAuthUser } from "./profileHelpers";

const FIELDS = ["name", ...PERSONAL_FIELDS.map((f) => f.name)];

export default function ProfileForm() {
  const { access_token } = useAuth();
  const [saved, setSaved] = useState(null);
  const [form, setForm] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!access_token) return;
    let active = true;
    userServices.getCurrentUser(access_token).then((res) => {
      if (!active) return;
      if (res.success) {
        // Unsaved edits survive a token refresh
        setSaved(res.data.data);
        setForm((prev) => ({ ...res.data.data, ...prev }));
      } else setError(res.error);
    });
    return () => {
      active = false;
    };
  }, [access_token]);

  if (error) return <Text as="p" color="red" align="center" mt="6">{error}</Text>;
  if (!saved) return <Flex justify="center" py="6"><Spinner size="3" /></Flex>;

  const changes = diffFields(FIELDS, form, saved);
  const set = (name) => (e) => {
    const { value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const save = async (e) => {
    e.preventDefault();
    if ("name" in changes && !changes.name) {
      toast.error("Name is required.");
      return;
    }
    setSaving(true);
    const res = await userServices.updateProfile(changes, access_token);
    setSaving(false);
    if (!res.success) return toast.error(res.error);
    toast.success("Profile updated");
    setSaved((prev) => ({ ...prev, ...changes }));
    if (changes.name) syncAuthUser({ name: changes.name });
  };

  return (
    <Flex direction="column" gap="4" py="2">
      <Flex gap="3" align="center">
        <AvatarEditor
          avatar={saved.avatar}
          name={saved.name}
          token={access_token}
          onChange={(avatar) => {
            setSaved((prev) => ({ ...prev, avatar }));
            syncAuthUser({ avatar });
          }}
        />
        <Box>
          <Text as="div" size="4" weight="bold">{saved.name}</Text>
          <Text as="div" size="1" color="gray">{saved.email}</Text>
        </Box>
      </Flex>
      <Separator size="4" />

      <Section title="Username" description="Saved on its own">
        <UsernameField
          savedUsername={saved.username || ""}
          token={access_token}
          onSaved={(username) => setSaved((prev) => ({ ...prev, username }))}
        />
      </Section>
      <Separator size="4" />

      <form onSubmit={save}>
        <Section title="Personal details" description="Your name, contact details and address">
          <Field label="Name">
            <TextField.Root value={form.name || ""} onChange={set("name")} aria-label="Name" />
          </Field>
          {PERSONAL_FIELDS.map(({ name, label, type }) => (
            <Field key={name} label={label}>
              <TextField.Root
                type={type}
                aria-label={label}
                value={type === "date" ? toDateInput(form[name]) : form[name] || ""}
                onChange={set(name)}
              />
            </Field>
          ))}
        </Section>
        <Flex justify="end" mt="4">
          <Button type="submit" loading={saving} disabled={Object.keys(changes).length === 0}>Save changes</Button>
        </Flex>
      </form>
    </Flex>
  );
}
