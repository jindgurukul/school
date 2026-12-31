"use client";

import React, { useRef, useState } from "react";
import {
  AlertDialog,
  Avatar,
  Box,
  Button,
  DropdownMenu,
  Flex,
  IconButton,
  Spinner,
} from "@radix-ui/themes";
import { Camera, ImageUp, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import userServices from "@/lib/services/userServices";
import uploadServices from "@/lib/services/uploadServices";
import { isOk, messageOf } from "./profileHelpers";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/gif"];
const ALLOWED_EXT = /\.(jpe?g|png|gif)$/i;
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Profile photo with change / remove.
 * Picking a photo uploads and saves it.
 * onChange(avatarUrlOrNull) is called after the server confirms.
 * saveAvatar(uploadedFile) / removeAvatar(): optional overrides (e.g. admin editing
 * another user); default to the logged-in user's own avatar endpoints.
 */
const AvatarEditor = ({
  avatar,
  name,
  token,
  onChange,
  saveAvatar = (uploaded) => userServices.updateAvatar(uploaded, token),
  removeAvatar = () => userServices.removeAvatar(token),
  size = { initial: "5", sm: "6" },
}) => {
  const inputRef = useRef(null);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const pickFile = () => inputRef.current?.click();

  const onFileSelected = (e) => {
    const selected = e.target.files?.[0];
    e.target.value = ""; // allow picking the same file again
    if (!selected) return;

    if (!ALLOWED_TYPES.includes(selected.type) && !ALLOWED_EXT.test(selected.name)) {
      toast.error("Please choose a JPG, PNG or GIF image.");
      return;
    }
    if (selected.size > MAX_BYTES) {
      toast.error("Image is too large. Maximum size is 5 MB.");
      return;
    }

    uploadPhoto(selected);
  };

  const uploadPhoto = async (file) => {
    setSaving(true);
    try {
      // 1. upload to the "avatars" folder
      const upload = await uploadServices.uploadSingleFile(file, "avatars", null, token);
      const uploaded = upload?.data?.uploaded_file;
      if (!isOk(upload) || !uploaded) {
        toast.error(messageOf(upload, "Photo upload failed."));
        return;
      }

      // 2. attach it to the profile (server deletes the old uploaded avatar)
      const res = await saveAvatar(uploaded);
      if (isOk(res)) {
        toast.success(res.data?.message || "Avatar updated successfully.");
        onChange?.(res.data?.avatar || null);
      } else {
        toast.error(messageOf(res, "Failed to update photo."));
      }
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setRemoving(true);
    const res = await removeAvatar();
    setRemoving(false);
    setConfirmRemove(false);

    if (isOk(res)) {
      toast.success(res.data?.message || "Photo removed.");
      onChange?.(null);
    } else {
      toast.error(messageOf(res, "Failed to remove photo."));
    }
  };

  const initials = (name || "?").trim().charAt(0).toUpperCase();

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.gif,image/jpeg,image/png,image/gif"
        hidden
        onChange={onFileSelected}
      />

      <Box style={{ position: "relative", flexShrink: 0 }}>
        <Avatar src={avatar || ""} fallback={initials} radius="full" size={size} />

        <DropdownMenu.Root>
          <DropdownMenu.Trigger disabled={saving || removing}>
            <IconButton
              size="1"
              radius="full"
              variant="solid"
              title="Change photo"
              aria-label="Change profile photo"
              style={{
                position: "absolute",
                right: -2,
                bottom: -2,
                boxShadow: "0 0 0 2px var(--color-background)",
              }}
            >
              {saving || removing ? <Spinner size="1" /> : <Camera size={13} />}
            </IconButton>
          </DropdownMenu.Trigger>
          <DropdownMenu.Content size="1">
            <DropdownMenu.Item onSelect={pickFile}>
              <ImageUp size={14} /> {avatar ? "Change photo" : "Upload photo"}
            </DropdownMenu.Item>
            {avatar && (
              <DropdownMenu.Item color="red" onSelect={() => setConfirmRemove(true)}>
                <Trash2 size={14} /> Remove photo
              </DropdownMenu.Item>
            )}
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </Box>

      {/* REMOVE CONFIRMATION */}
      <AlertDialog.Root open={confirmRemove} onOpenChange={setConfirmRemove}>
        <AlertDialog.Content maxWidth="380px">
          <AlertDialog.Title>Remove profile photo?</AlertDialog.Title>
          <AlertDialog.Description size="2">
            Your initials will be shown instead.
          </AlertDialog.Description>
          <Flex gap="2" mt="4" justify="end">
            <AlertDialog.Cancel>
              <Button variant="soft" color="gray" disabled={removing}>
                Cancel
              </Button>
            </AlertDialog.Cancel>
            <Button color="red" onClick={remove} loading={removing}>
              Remove
            </Button>
          </Flex>
        </AlertDialog.Content>
      </AlertDialog.Root>
    </>
  );
};

export default AvatarEditor;
