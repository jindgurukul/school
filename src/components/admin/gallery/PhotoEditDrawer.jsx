/* eslint-disable react-hooks/set-state-in-effect -- data is loaded in effects */
"use client";

import React, { useEffect, useState } from "react";
import {
  Badge,
  Box,
  Button,
  Dialog,
  Flex,
  Select,
  Separator,
  Table,
  Text,
  TextArea,
  TextField,
} from "@radix-ui/themes";
import toast from "react-hot-toast";
import { FaDownload, FaRedo, FaTimes } from "react-icons/fa";
import galleryServices, {
  errorOf,
  exifRows,
  formatBytes,
  formatDate,
  isOk,
} from "@/lib/services/galleryServices";

// "2026-03-14 09:30:00" ⇄ "2026-03-14T09:30" for <input type="datetime-local">
const toInput = (v) => (v ? String(v).replace(" ", "T").slice(0, 16) : "");
const fromInput = (v) => (v ? `${v.replace("T", " ")}:00` : null);

const Field = ({ label, children }) => (
  <Box>
    <Text as="div" size="2" mb="1" weight="bold">
      {label}
    </Text>
    {children}
  </Box>
);

/**
 * Right-side drawer to edit one photo: metadata, EXIF and optimized variants.
 */
export default function PhotoEditDrawer({ image, token, onClose, onSaved, onRegenerate }) {
  const [detail, setDetail] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!image) return;
    setDetail(null);
    setForm({
      title: image.title || "",
      caption: image.caption || "",
      alt_text: image.alt_text || "",
      taken_at: toInput(image.taken_at),
      status: image.status || "active",
    });
    galleryServices.getAdminImage(image.id, token).then((res) => {
      if (isOk(res)) setDetail(res.data?.data || null);
    });
  }, [image, token]);

  if (!image) return null;
  const photo = { ...image, ...(detail || {}) };
  const variants = detail?.variants || [];
  const exif = exifRows(photo.exif);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleSave = async () => {
    setSaving(true);
    const payload = {
      id: image.id,
      title: form.title.trim() || null,
      caption: form.caption.trim() || null,
      alt_text: form.alt_text.trim() || null,
      taken_at: fromInput(form.taken_at),
      status: form.status,
    };
    const res = await galleryServices.updateImage(payload, token);
    setSaving(false);
    if (!isOk(res)) {
      toast.error(errorOf(res, "Could not save photo"));
      return;
    }
    toast.success("Photo updated");
    onSaved?.({ ...payload });
    onClose();
  };

  return (
    <Dialog.Root open onOpenChange={(o) => !o && onClose()}>
      <Dialog.Content
        aria-describedby={undefined}
        style={{
          position: "fixed",
          top: 0,
          right: 0,
          left: "auto",
          bottom: 0,
          transform: "none",
          margin: 0,
          height: "100vh",
          maxHeight: "100vh",
          width: "min(520px, 100vw)",
          maxWidth: "100vw",
          borderRadius: 0,
          overflowY: "auto",
        }}
      >
        <Flex justify="between" align="center" mb="3">
          <Dialog.Title mb="0">Edit Photo</Dialog.Title>
          <Dialog.Close>
            <Button variant="ghost" color="gray" aria-label="Close">
              <FaTimes />
            </Button>
          </Dialog.Close>
        </Flex>

        <Box
          style={{
            background: photo.dominant_color || "var(--gray-3)",
            borderRadius: 10,
            overflow: "hidden",
            aspectRatio: photo.width && photo.height ? `${photo.width} / ${photo.height}` : "4 / 3",
            maxHeight: 320,
            display: "flex",
            justifyContent: "center",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo.display_url || photo.thumbnail_url}
            alt={photo.alt_text || ""}
            style={{ maxWidth: "100%", maxHeight: 320, objectFit: "contain" }}
          />
        </Box>

        <Flex gap="2" mt="2" wrap="wrap" align="center">
          <Text size="1" color="gray">
            {photo.original_filename || photo.public_id} · {photo.width}×{photo.height} ·{" "}
            {formatBytes(photo.file_size)} · {photo.mime_type}
          </Text>
          {photo.processing_status === "failed" && (
            <Badge color="red" variant="soft">
              Processing failed
            </Badge>
          )}
          {photo.processing_status === "pending" && (
            <Badge color="blue" variant="soft">
              Processing
            </Badge>
          )}
        </Flex>
        {photo.processing_status === "failed" && (
          <Flex mt="2" gap="2" align="center" wrap="wrap">
            <Text size="1" color="red" style={{ flex: 1 }}>
              {photo.processing_error || "The optimized copies could not be created."}
            </Text>
            <Button size="1" color="red" variant="soft" onClick={() => onRegenerate?.(image)}>
              <FaRedo /> Regenerate
            </Button>
          </Flex>
        )}
        <Flex gap="3" mt="2">
          <a href={photo.download_url} rel="nofollow" style={{ fontSize: 13 }}>
            <FaDownload /> Original
          </a>
          <Text size="1" color="gray">
            {photo.download_count || 0} downloads
          </Text>
        </Flex>

        <Separator size="4" my="3" />

        <Flex direction="column" gap="3">
          <Field label="Title">
            <TextField.Root value={form.title} onChange={set("title")} />
          </Field>
          <Field label="Caption">
            <TextArea rows={2} value={form.caption} onChange={set("caption")} />
          </Field>
          <Field label="Alt text (for screen readers and SEO)">
            <TextField.Root
              value={form.alt_text}
              onChange={set("alt_text")}
              placeholder="Describe what is in the photo"
            />
          </Field>
          <Flex gap="3" wrap="wrap">
            <Box style={{ flex: "1 1 200px" }}>
              <Field label="Taken at">
                <TextField.Root type="datetime-local" value={form.taken_at} onChange={set("taken_at")} />
              </Field>
            </Box>
            <Box style={{ flex: "1 1 140px" }}>
              <Field label="Visibility">
                <Select.Root value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <Select.Trigger style={{ width: "100%" }} />
                  <Select.Content>
                    <Select.Item value="active">Visible</Select.Item>
                    <Select.Item value="inactive">Hidden</Select.Item>
                  </Select.Content>
                </Select.Root>
              </Field>
            </Box>
          </Flex>
          <Flex justify="end" gap="3">
            <Button variant="soft" color="gray" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </Button>
          </Flex>
        </Flex>

        <Separator size="4" my="3" />

        <Text as="div" size="2" weight="bold" mb="1">
          Camera (EXIF)
        </Text>
        {exif.length ? (
          <Box
            style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "2px 12px", fontSize: 13 }}
          >
            {exif.map(([k, v]) => (
              <React.Fragment key={k}>
                <Text color="gray">{k}</Text>
                <Text>{v}</Text>
              </React.Fragment>
            ))}
            {photo.taken_at && (
              <>
                <Text color="gray">Taken</Text>
                <Text>{formatDate(photo.taken_at)}</Text>
              </>
            )}
          </Box>
        ) : (
          <Text size="1" color="gray">
            No EXIF data.
          </Text>
        )}

        <Separator size="4" my="3" />

        <Text as="div" size="2" weight="bold" mb="1">
          Optimized copies
        </Text>
        {!detail ? (
          <Text size="1" color="gray">
            Loading...
          </Text>
        ) : variants.length === 0 ? (
          <Text size="1" color="gray">
            No optimized copies yet.
          </Text>
        ) : (
          <Table.Root size="1" variant="surface">
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeaderCell>Variant</Table.ColumnHeaderCell>
                <Table.ColumnHeaderCell>Size</Table.ColumnHeaderCell>
                <Table.ColumnHeaderCell>Format</Table.ColumnHeaderCell>
                <Table.ColumnHeaderCell>File</Table.ColumnHeaderCell>
                <Table.ColumnHeaderCell>Saved</Table.ColumnHeaderCell>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {variants.map((v) => (
                <Table.Row key={v.variant_key}>
                  <Table.Cell>
                    <a href={v.url} target="_blank" rel="noreferrer">
                      {v.variant_key}
                    </a>
                    {Number(v.is_eager) === 1 && (
                      <Badge ml="1" size="1" variant="soft">
                        eager
                      </Badge>
                    )}
                  </Table.Cell>
                  <Table.Cell>
                    {v.width}×{v.height}
                  </Table.Cell>
                  <Table.Cell>
                    {v.format}
                    {v.quality ? ` q${v.quality}` : ""}
                  </Table.Cell>
                  <Table.Cell>{formatBytes(v.file_size)}</Table.Cell>
                  <Table.Cell>
                    <Text color="green">
                      {v.savings_percent != null ? `${v.savings_percent}%` : "–"}
                    </Text>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        )}
      </Dialog.Content>
    </Dialog.Root>
  );
}
