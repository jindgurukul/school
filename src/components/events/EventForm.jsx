"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Box, Button, Callout, Card, Flex, Grid, Text, TextArea, TextField } from "@radix-ui/themes";
import toast from "react-hot-toast";
import "react-quill-new/dist/quill.snow.css";
import { useAuth } from "@/context/AuthContext";
import useAdminAccess from "@/lib/hooks/useAdminAccess";
import uploadServices from "@/lib/services/uploadServices";
import eventServices from "@/lib/services/eventServices";
import { conf } from "@/lib/conf";
import useWebsiteFilter from "@/lib/hooks/useWebsiteFilter";
import { useAdminWebsites } from "@/context/AdminWebsitesContext";
import ChoiceButtons from "@/components/admin/common/ChoiceButtons";

const ReactQuill = dynamic(() => import("react-quill-new"), { ssr: false });

const EMPTY = {
  department: "",
  title: "",
  slug: "",
  excerpt: "",
  description: "",
  cover_image_url: "",
  image_alt_text: "",
  start_date: "",
  start_time: "",
  end_date: "",
  end_time: "",
  location_name: "",
  location_address: "",
  location_map_url: "",
  meta_title: "",
  meta_description: "",
  meta_keywords: "",
  canonical_url: "",
  status: "draft",
};

const STATUSES = [
  { key: "draft", title: "Draft" },
  { key: "published", title: "Published" },
  { key: "archived", title: "Archived" },
];

const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024;

const slugify = (text = "") =>
  text.toLowerCase().trim().replace(/\s+/g, "-").replace(/[^\w-]+/g, "").replace(/-{2,}/g, "-");

// Quill exports every space as &nbsp; (which stops lines from wrapping) and an
// empty editor as an empty paragraph.
const cleanHtml = (html = "") => {
  const clean = html.replace(/&nbsp;/g, " ");
  const hasContent = /<(img|iframe|video)/i.test(clean) || clean.replace(/<[^>]*>/g, "").trim();
  return hasContent ? clean : "";
};

const Field = ({ label, error, children }) => (
  <Box>
    <label>
      <Text as="div" size="1" weight="medium" color="gray" mb="1">{label}</Text>
      {children}
    </label>
    {error && <Text as="div" size="1" color="red" mt="1">{error}</Text>}
  </Box>
);

export default function EventForm({ mode = "create", eventData = null }) {
  const isEdit = mode === "edit";
  const { access_token } = useAuth();
  const can = useAdminAccess();
  const router = useRouter();
  const fileRef = useRef(null);

  const [form, setForm] = useState(() =>
    Object.fromEntries(Object.entries(EMPTY).map(([k, v]) => [k, eventData?.[k] ?? v])),
  );
  const [slugEdited, setSlugEdited] = useState(isEdit);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  // A new event starts on the website chosen in the events list
  const websites = useAdminWebsites();
  const [website] = useWebsiteFilter();
  useEffect(() => {
    if (isEdit || !website || website === "all") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setForm((prev) => (prev.department ? prev : { ...prev, department: website }));
  }, [isEdit, website]);

  const allowed = can(isEdit ? "events-edit" : "events-create");
  const coverUrl = form.cover_image_url ? `${conf.uploadsURL}/events/${form.cover_image_url}` : "";

  const set = (name) => (e) => {
    const { value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
      // The slug follows the title until it is edited by hand
      ...(name === "title" && !slugEdited ? { slug: slugify(value) } : {}),
    }));
    if (name === "slug") setSlugEdited(true);
  };

  const input = (name, props = {}) => (
    <TextField.Root
      value={form[name]}
      onChange={set(name)}
      color={errors[name] ? "red" : undefined}
      aria-invalid={Boolean(errors[name])}
      {...props}
    />
  );

  const validate = () => {
    const e = {};
    if (!form.department) e.department = "Website is required";
    if (!form.title.trim()) e.title = "Title is required";
    if (!form.slug.trim()) e.slug = "Slug is required";
    if (!form.start_date) e.start_date = "Start date is required";
    if (!form.end_date) e.end_date = "End date is required";
    else if (form.start_date && form.end_date < form.start_date) {
      e.end_date = "End date cannot be earlier than start date";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const uploadCover = async (file) => {
    if (!file || uploading) return;
    // The API does not accept WebP
    if (!["image/jpeg", "image/png", "image/gif"].includes(file.type)) {
      toast.error("Only JPG, PNG or GIF images are allowed.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Image must be below 1.5 MB.");
      return;
    }
    setUploading(true);
    const res = await uploadServices.uploadSingleFile(file, "events", null, access_token);
    setUploading(false);
    if (res.success && res.data.uploaded_file) {
      setForm((prev) => ({ ...prev, cover_image_url: res.data.uploaded_file }));
    } else {
      toast.error(res.error || "Upload failed.");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    if (!validate()) return;

    // Empty optional fields are stored as NULL ("" is not a valid TIME)
    const payload = Object.fromEntries(
      Object.entries({ ...form, description: cleanHtml(form.description) }).map(([k, v]) => [k, typeof v === "string" && !v.trim() ? null : v]),
    );
    payload.slug = form.slug.trim();

    setSaving(true);
    const res = isEdit
      ? await eventServices.updateEvent({ id: eventData.id, ...payload }, access_token)
      : await eventServices.createEvent(payload, access_token);
    setSaving(false);

    if (!res.success) {
      setMessage(res.error || "Something went wrong.");
      return;
    }
    toast.success(isEdit ? "Event updated" : "Event created");
    router.push("/admin/events");
  };

  if (!allowed) {
    return <Text as="p" color="gray" align="center" mt="6">You do not have permission to do this.</Text>;
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Text as="div" size="3" weight="bold" mb="3">{isEdit ? "Edit Event" : "Create Event"}</Text>

      <Grid columns={{ initial: "1", md: "3fr 1fr" }} gap="3">
        <Flex direction="column" gap="3" minWidth="0">
          <Box>
            <Text as="div" size="1" weight="medium" color="gray" mb="1">Website *</Text>
            <ChoiceButtons
              label="Website"
              options={websites}
              value={form.department}
              invalid={Boolean(errors.department)}
              onChange={(department) => setForm((prev) => ({ ...prev, department }))}
            />
            {errors.department && <Text as="div" size="1" color="red" mt="1">{errors.department}</Text>}
          </Box>
          <Field label="Title *" error={errors.title}>{input("title")}</Field>
          <Field label="Slug *" error={errors.slug}>{input("slug")}</Field>
          <Field label="Excerpt">
            <TextArea rows={2} maxLength={500} value={form.excerpt} onChange={set("excerpt")} />
          </Field>

          <Box>
            <Text as="div" size="1" weight="medium" color="gray" mb="1">Description</Text>
            <ReactQuill
              theme="snow"
              value={form.description}
              onChange={(html) => setForm((prev) => ({ ...prev, description: html }))}
            />
          </Box>

          <Grid columns={{ initial: "1", sm: "2" }} gap="3">
            <Field label="Start date *" error={errors.start_date}>{input("start_date", { type: "date" })}</Field>
            <Field label="Start time">{input("start_time", { type: "time" })}</Field>
            <Field label="End date *" error={errors.end_date}>{input("end_date", { type: "date" })}</Field>
            <Field label="End time">{input("end_time", { type: "time" })}</Field>
          </Grid>

          <Field label="Location name">{input("location_name")}</Field>
          <Field label="Location address">{input("location_address")}</Field>
          <Field label="Google Map URL">{input("location_map_url", { type: "url" })}</Field>
        </Flex>

        <Flex direction="column" gap="3" minWidth="0">
          <Card>
            <Text as="div" size="2" weight="bold" mb="2">Featured image</Text>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                uploadCover(e.dataTransfer.files?.[0]);
              }}
              style={{
                width: "100%",
                minHeight: 150,
                padding: 12,
                borderRadius: 6,
                cursor: "pointer",
                border: `1px dashed ${dragActive ? "var(--accent-9)" : "var(--gray-8)"}`,
                background: dragActive ? "var(--accent-a3)" : "var(--gray-2)",
              }}
            >
              {uploading ? (
                <Text size="2">Uploading...</Text>
              ) : coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={coverUrl} alt="Cover preview" style={{ width: "100%", maxHeight: 160, objectFit: "contain" }} />
              ) : (
                <Text size="1" color="gray">Click or drop an image (JPG, PNG, GIF, max 1.5 MB)</Text>
              )}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/gif"
              hidden
              onChange={(e) => {
                uploadCover(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            {form.cover_image_url && (
              <Button
                type="button"
                size="1"
                color="red"
                variant="soft"
                mt="2"
                style={{ width: "100%" }}
                onClick={() => setForm((prev) => ({ ...prev, cover_image_url: "" }))}
              >
                Remove image
              </Button>
            )}
            <Box mt="2"><Field label="Image alt text">{input("image_alt_text")}</Field></Box>
          </Card>

          <Card>
            <Text as="div" size="2" weight="bold" mb="2">SEO</Text>
            <Flex direction="column" gap="2">
              <Field label="Meta title">{input("meta_title")}</Field>
              <Field label="Meta description">
                <TextArea rows={2} maxLength={255} value={form.meta_description} onChange={set("meta_description")} />
              </Field>
              <Field label="Keywords">{input("meta_keywords")}</Field>
              <Field label="Canonical URL">{input("canonical_url", { type: "url" })}</Field>
            </Flex>
          </Card>

          <Card>
            <Text as="div" size="2" weight="bold" mb="2">Status</Text>
            <ChoiceButtons
              label="Status"
              options={STATUSES}
              value={form.status}
              onChange={(status) => setForm((prev) => ({ ...prev, status }))}
            />
            {message && (
              <Callout.Root color="red" size="1" mt="2" role="alert">
                <Callout.Text>{message}</Callout.Text>
              </Callout.Root>
            )}
            <Button type="submit" mt="3" style={{ width: "100%" }} loading={saving} disabled={uploading}>
              {isEdit ? "Update Event" : "Save Event"}
            </Button>
          </Card>
        </Flex>
      </Grid>
    </form>
  );
}
