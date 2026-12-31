/* eslint-disable react-hooks/set-state-in-effect -- data is loaded in effects */
"use client";

import React, { useEffect, useState } from "react";
import {
  Box,
  Button,
  Dialog,
  Flex,
  Switch,
  Text,
  TextArea,
  TextField,
} from "@radix-ui/themes";
import toast from "react-hot-toast";
import { FaExclamationTriangle } from "react-icons/fa";
import { useAdminWebsites } from "@/context/AdminWebsitesContext";
import ChoiceButtons from "@/components/admin/common/ChoiceButtons";
import galleryServices, { errorOf, flag, isOk } from "@/lib/services/galleryServices";

const EMPTY = {
  department: "",
  title: "",
  slug: "",
  description: "",
  location: "",
  event_date: "",
  status: "active",
  is_featured: 0,
  allow_download: 1,
  show_on_website: true,
  show_on_app: true,
};

const Field = ({ label, children, hint }) => (
  <Box>
    <Text as="div" size="2" mb="1" weight="bold">
      {label}
    </Text>
    {children}
    {hint && (
      <Text as="div" size="1" color="gray" mt="1">
        {hint}
      </Text>
    )}
  </Box>
);

/**
 * Album metadata form.
 * mode "dialog" (create/edit popup) or "inline" (album editor page).
 * album = null → create mode.
 */
export function AlbumForm({ album, token, defaultWebsite = "", onSaved, onCancel, submitLabel }) {
  const isEdit = Boolean(album?.id);
  const websites = useAdminWebsites();

  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setForm(
      album
        ? {
            department: album.department || "",
            title: album.title || "",
            slug: album.slug || "",
            description: album.description || "",
            location: album.location || "",
            event_date: (album.event_date || "").slice(0, 10),
            status: album.status || "active",
            is_featured: Number(album.is_featured) ? 1 : 0,
            allow_download: Number(album.allow_download ?? 1) ? 1 : 0,
            show_on_website: flag(album.show_on_website),
            show_on_app: flag(album.show_on_app),
          }
        : { ...EMPTY, department: defaultWebsite },
    );
    setError("");
  }, [album, defaultWebsite]);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleSave = async () => {
    if (!form.department) {
      setError("Choose the website for this album.");
      return;
    }
    if (!form.title.trim()) {
      setError("Title is required.");
      return;
    }
    setSaving(true);
    setError("");

    const payload = {
      department: form.department,
      title: form.title.trim(),
      description: form.description.trim() || null,
      location: form.location.trim() || null,
      event_date: form.event_date || null,
      status: form.status,
      is_featured: form.is_featured,
      allow_download: form.allow_download,
      show_on_website: form.show_on_website,
      show_on_app: form.show_on_app,
    };
    // Blank slug on create = let the server generate it from the title
    if (form.slug.trim()) payload.slug = form.slug.trim();

    const res = isEdit
      ? await galleryServices.updateAlbum({ id: album.id, ...payload }, token)
      : await galleryServices.createAlbum(payload, token);

    setSaving(false);
    if (!isOk(res)) {
      setError(errorOf(res, "Could not save album"));
      return;
    }
    toast.success(isEdit ? "Album updated" : "Album created");
    onSaved?.(isEdit ? album.id : res.data?.album_id, res.data);
  };

  return (
    <Flex direction="column" gap="3">
      <Field label="Website *" hint={isEdit ? "Changing this moves the album to another website." : ""}>
        <ChoiceButtons
          label="Website"
          options={websites}
          value={form.department}
          onChange={(department) => setForm({ ...form, department })}
        />
      </Field>

      <Field label="Title *">
        <TextField.Root
          placeholder="E.g., Annual Function 2026"
          value={form.title}
          onChange={set("title")}
        />
      </Field>

      <Field label="Slug" hint="Used in the album URL. Leave blank to generate from the title.">
        <TextField.Root placeholder="annual-function-2026" value={form.slug} onChange={set("slug")} />
      </Field>

      <Flex gap="3" wrap="wrap">
        <Box style={{ flex: "1 1 180px" }}>
          <Field label="Event date">
            <TextField.Root type="date" value={form.event_date} onChange={set("event_date")} />
          </Field>
        </Box>
        <Box style={{ flex: "2 1 220px" }}>
          <Field label="Location">
            <TextField.Root
              placeholder="E.g., Jind"
              value={form.location}
              onChange={set("location")}
            />
          </Field>
        </Box>
      </Flex>

      <Field label="Description">
        <TextArea
          placeholder="Short description (optional)"
          rows={3}
          value={form.description}
          onChange={set("description")}
        />
      </Field>

      <Flex gap="5" mt="1" wrap="wrap">
        <Text as="label" size="2">
          <Flex gap="2" align="center">
            <Switch
              checked={form.status === "active"}
              onCheckedChange={(v) => setForm({ ...form, status: v ? "active" : "inactive" })}
            />
            Active
          </Flex>
        </Text>
        <Text as="label" size="2">
          <Flex gap="2" align="center">
            <Switch
              color="amber"
              checked={form.is_featured === 1}
              onCheckedChange={(v) => setForm({ ...form, is_featured: v ? 1 : 0 })}
            />
            Featured
          </Flex>
        </Text>
        <Text as="label" size="2">
          <Flex gap="2" align="center">
            <Switch
              color="green"
              checked={form.allow_download === 1}
              onCheckedChange={(v) => setForm({ ...form, allow_download: v ? 1 : 0 })}
            />
            Allow downloads
          </Flex>
        </Text>
      </Flex>

      <Box>
        <Text as="div" size="2" mb="2" weight="bold">
          Visible on
        </Text>
        <Flex gap="5" wrap="wrap">
          <Text as="label" size="2">
            <Flex gap="2" align="start">
              <Switch
                mt="1"
                checked={form.show_on_website}
                onCheckedChange={(v) => setForm({ ...form, show_on_website: v })}
              />
              <Box>
                <Text as="div">Show on website</Text>
                <Text as="div" size="1" color="gray">
                  Album is listed on the website
                </Text>
              </Box>
            </Flex>
          </Text>
          <Text as="label" size="2">
            <Flex gap="2" align="start">
              <Switch
                mt="1"
                checked={form.show_on_app}
                onCheckedChange={(v) => setForm({ ...form, show_on_app: v })}
              />
              <Box>
                <Text as="div">Show on app</Text>
                <Text as="div" size="1" color="gray">
                  Album is listed in the mobile app
                </Text>
              </Box>
            </Flex>
          </Text>
        </Flex>
        {form.status === "active" && !form.show_on_website && !form.show_on_app && (
          <Flex
            gap="2"
            align="center"
            mt="2"
            p="2"
            style={{ background: "var(--amber-3)", borderRadius: 6 }}
          >
            <FaExclamationTriangle color="var(--amber-11)" />
            <Text size="1" color="amber">
              This album is active but hidden on both the website and the app, so no visitors will
              see it.
            </Text>
          </Flex>
        )}
      </Box>

      {error && (
        <Text size="2" color="red">
          {error}
        </Text>
      )}

      <Flex justify="end" gap="3" mt="2">
        {onCancel && (
          <Button variant="soft" color="gray" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
        )}
        <Button onClick={handleSave} disabled={saving}>
          {saving ? "Saving..." : submitLabel || (isEdit ? "Save Changes" : "Create Album")}
        </Button>
      </Flex>
    </Flex>
  );
}

export default function AlbumFormDialog({ open, onOpenChange, album, token, defaultWebsite, onSaved }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Content style={{ maxWidth: 560 }}>
        <Dialog.Title>{album ? "Edit Album" : "New Album"}</Dialog.Title>
        <Dialog.Description size="2" mb="4">
          {album
            ? "Update the album details. Photos are managed on the album page."
            : "Create the album, then upload photos to it."}
        </Dialog.Description>
        {open && (
          <AlbumForm
            album={album}
            token={token}
            defaultWebsite={defaultWebsite}
            onCancel={() => onOpenChange(false)}
            onSaved={(...args) => {
              onOpenChange(false);
              onSaved?.(...args);
            }}
          />
        )}
      </Dialog.Content>
    </Dialog.Root>
  );
}
