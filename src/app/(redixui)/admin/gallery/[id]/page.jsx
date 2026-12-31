/* eslint-disable react-hooks/set-state-in-effect -- data is loaded in effects */
"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Badge,
  Box,
  Button,
  Card,
  Dialog,
  DropdownMenu,
  Flex,
  Heading,
  IconButton,
  SegmentedControl,
  Select,
  Text,
  TextField,
} from "@radix-ui/themes";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  FaArrowLeft,
  FaChevronDown,
  FaEdit,
  FaEllipsisV,
  FaEye,
  FaEyeSlash,
  FaFolderOpen,
  FaImages,
  FaPlus,
  FaRedo,
  FaSort,
  FaTh,
  FaThLarge,
  FaTimes,
  FaTrash,
} from "react-icons/fa";

import { useAuth } from "@/context/AuthContext";
import galleryServices, {
  errorOf,
  flag,
  formatBytes,
  formatDate,
  isOk,
  listOf,
} from "@/lib/services/galleryServices";
import { websiteTitle } from "@/lib/constants";
import { AlbumForm } from "@/components/admin/gallery/AlbumFormDialog";
import PhotoUploader from "@/components/admin/gallery/PhotoUploader";
import SortablePhotoGrid from "@/components/admin/gallery/SortablePhotoGrid";
import PhotoEditDrawer from "@/components/admin/gallery/PhotoEditDrawer";
import VisibilityBadges from "@/components/admin/gallery/VisibilityBadges";

const SORT_OPTIONS = [
  ["taken_at", "asc", "Date taken (oldest first)"],
  ["taken_at", "desc", "Date taken (newest first)"],
  ["created_at", "asc", "Upload date (oldest first)"],
  ["created_at", "desc", "Upload date (newest first)"],
  ["original_filename", "asc", "File name (A–Z)"],
  ["title", "asc", "Title (A–Z)"],
  ["file_size", "desc", "File size (largest first)"],
];

export default function AlbumEditorPage() {
  const { id } = useParams();
  const router = useRouter();
  const { access_token } = useAuth();

  const [album, setAlbum] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [limits, setLimits] = useState(null);
  const [images, setImages] = useState([]);
  const [loadingImages, setLoadingImages] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [tileSize, setTileSize] = useState("small");

  const [status, setStatus] = useState("all");
  const [processing, setProcessing] = useState("all");
  const [selected, setSelected] = useState(() => new Set());

  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState(null); // { title, body, action, label }
  const [moveOpen, setMoveOpen] = useState(false);
  const [albums, setAlbums] = useState([]);
  const [moveTarget, setMoveTarget] = useState("");

  const isFiltered = status !== "all" || processing !== "all";
  const coverId = album?.cover_image_id ?? album?.cover_image?.id;

  /* ================= LOAD ================= */
  const fetchAlbum = useCallback(async () => {
    if (!access_token) return;
    const res = await galleryServices.getAdminAlbum(id, access_token, { images_limit: 1 });
    if (isOk(res) && res.data?.data) setAlbum(res.data.data);
    else if (res.status === 404) setNotFound(true);
    else toast.error(errorOf(res, "Could not load album"));
  }, [id, access_token]);

  // All photos (paged at the API max) so drag-and-drop sees the full order
  const fetchImages = useCallback(async () => {
    if (!access_token) return;
    setLoadingImages(true);
    const all = [];
    for (let page = 1; ; page++) {
      const res = await galleryServices.getAdminImages(
        {
          album_id: id,
          page,
          limit: 500,
          sort_by: "sort_order",
          sort_dir: "asc",
          status: status === "all" ? "" : status,
          processing_status: processing === "all" ? "" : processing,
        },
        access_token,
      );
      if (!isOk(res)) {
        toast.error(errorOf(res, "Could not load photos"));
        break;
      }
      all.push(...listOf(res.data));
      if (page >= (res.data?.total_pages || 1)) break;
    }
    setImages(all);
    setSelected((prev) => new Set([...prev].filter((x) => all.some((img) => img.id === x))));
    setLoadingImages(false);
  }, [id, access_token, status, processing]);

  useEffect(() => {
    fetchAlbum();
  }, [fetchAlbum]);

  useEffect(() => {
    fetchImages();
  }, [fetchImages]);

  useEffect(() => {
    if (!access_token) return;
    galleryServices.getStats(access_token).then((res) => {
      if (isOk(res)) setLimits((res.data?.data || res.data)?.image_processing || null);
    });
  }, [access_token]);

  const refreshAll = () => {
    fetchAlbum();
    fetchImages();
  };

  /* ================= HELPERS ================= */
  const run = async (promise, success, fallback) => {
    setBusy(true);
    const res = await promise;
    setBusy(false);
    if (!isOk(res)) {
      toast.error(errorOf(res, fallback));
      return false;
    }
    if (success) toast.success(typeof success === "function" ? success(res) : success);
    return true;
  };

  const patchLocal = (ids, change) =>
    setImages((list) => list.map((img) => (ids.includes(img.id) ? { ...img, ...change } : img)));

  /* ================= ACTIONS ================= */
  const handleReorder = async (next) => {
    const previous = images;
    setImages(next);
    const ok = await run(
      galleryServices.reorderImages(album.id, next.map((img) => img.id), access_token),
      null,
      "Could not save order",
    );
    if (!ok) setImages(previous);
  };

  const handleSort = async (sort_by, sort_dir) => {
    const ok = await run(
      galleryServices.sortImages(album.id, sort_by, sort_dir, access_token),
      "Photos sorted",
      "Could not sort photos",
    );
    if (ok) fetchImages();
  };

  // Optimistic website / app visibility toggle from the header badges
  const toggleAlbumPlatform = async (field) => {
    const previous = album[field];
    const next = !flag(previous);
    setAlbum((a) => ({ ...a, [field]: next }));
    const res = await galleryServices.updateAlbum({ id: album.id, [field]: next }, access_token);
    if (!isOk(res)) {
      setAlbum((a) => ({ ...a, [field]: previous }));
      toast.error(errorOf(res, "Could not update visibility"));
    }
  };

  const setCover = async (image) => {
    const ok = await run(
      galleryServices.setCover(album.id, image.id, access_token),
      "Cover updated",
      "Could not set cover",
    );
    if (ok) setAlbum((a) => ({ ...a, cover_image_id: image.id, cover_image: image }));
  };

  const setVisibility = async (ids, value) => {
    const ok = await run(
      galleryServices.setImagesStatus(ids, value, access_token),
      `${ids.length} photo${ids.length > 1 ? "s" : ""} ${value === "active" ? "shown" : "hidden"}`,
      "Could not update photos",
    );
    if (ok) {
      patchLocal(ids, { status: value });
      if (isFiltered) fetchImages();
      fetchAlbum();
    }
  };

  const regenerate = async (ids) => {
    patchLocal(ids, { processing_status: "pending", processing_error: null });
    const ok = await run(
      galleryServices.regenerateImages(ids, access_token),
      "Optimized copies rebuilt",
      "Could not regenerate",
    );
    fetchImages();
    return ok;
  };

  const removeImages = (ids) =>
    setConfirm({
      title: `Delete ${ids.length} photo${ids.length > 1 ? "s" : ""}`,
      body: "The photos and their original files will be permanently deleted. This cannot be undone.",
      label: "Delete",
      action: async () => {
        const ok = await run(
          galleryServices.deleteImages(ids, access_token),
          "Deleted",
          "Could not delete photos",
        );
        if (ok) {
          setImages((list) => list.filter((img) => !ids.includes(img.id)));
          setSelected(new Set());
          fetchAlbum();
        }
      },
    });

  const deleteAlbum = () =>
    setConfirm({
      title: "Delete Album",
      body: `This permanently deletes "${album.title}" and all ${album.image_count || images.length} photos in it, including the original files. This cannot be undone.`,
      label: "Delete Album",
      typeToConfirm: true,
      action: async () => {
        const ok = await run(
          galleryServices.deleteAlbum(album.id, access_token),
          "Album deleted",
          "Could not delete album",
        );
        if (ok) router.push("/admin/gallery");
      },
    });

  const openMove = async () => {
    setMoveTarget("");
    setMoveOpen(true);
    const res = await galleryServices.getAdminAlbums(
      { limit: 500, sort_by: "title", sort_dir: "asc" },
      access_token,
    );
    if (isOk(res)) setAlbums(listOf(res.data).filter((a) => a.id !== album.id));
  };

  const moveSelected = async () => {
    const ids = [...selected];
    const ok = await run(
      galleryServices.moveImages(ids, Number(moveTarget), access_token),
      `Moved ${ids.length} photo${ids.length > 1 ? "s" : ""}`,
      "Could not move photos",
    );
    if (ok) {
      setMoveOpen(false);
      setImages((list) => list.filter((img) => !ids.includes(img.id)));
      setSelected(new Set());
      fetchAlbum();
    }
  };

  const onAction = (action, image) => {
    if (action === "edit") setEditing(image);
    else if (action === "cover") setCover(image);
    else if (action === "show") setVisibility([image.id], "active");
    else if (action === "hide") setVisibility([image.id], "inactive");
    else if (action === "regenerate") regenerate([image.id]);
    else if (action === "delete") removeImages([image.id]);
  };

  const toggleSelect = useCallback(
    (imageId) =>
      setSelected((prev) => {
        const next = new Set(prev);
        next.has(imageId) ? next.delete(imageId) : next.add(imageId);
        return next;
      }),
    [],
  );

  // New uploads appear right away; the full list is refetched when the queue ends
  const onUploaded = useCallback(
    (uploaded) => {
      if (isFiltered) return;
      setImages((list) => {
        const seen = new Set(list.map((img) => img.id));
        return [...list, ...uploaded.filter((img) => img?.id && !seen.has(img.id))];
      });
    },
    [isFiltered],
  );
  const onIdle = useCallback(() => {
    fetchImages();
    fetchAlbum();
  }, [fetchImages, fetchAlbum]);

  const failedCount = useMemo(
    () => images.filter((img) => img.processing_status === "failed").length,
    [images],
  );
  const selectedIds = [...selected];

  /* ================= RENDER ================= */
  if (notFound) {
    return (
      <Card variant="surface">
        <Text as="div" align="center" py="4">
          Album not found. <Button variant="ghost" onClick={() => router.push("/admin/gallery")}>Back to albums</Button>
        </Text>
      </Card>
    );
  }
  if (!album) {
    return (
      <Text as="div" align="center" color="gray" py="6">
        Loading album...
      </Text>
    );
  }

  return (
    <Box
      onDragEnter={(e) => {
        // Dragging files from the desktop onto the page opens the uploader
        if (Array.from(e.dataTransfer?.types || []).includes("Files")) setUploadOpen(true);
      }}
    >
      {/* HEADER */}
      <Button variant="ghost" size="1" mb="3" onClick={() => router.push("/admin/gallery")}>
        <FaArrowLeft /> All albums
      </Button>

      <Card variant="surface" mb="4">
        <Flex gap="4" align="center" wrap="wrap">
          <Box
            style={{
              width: 88,
              height: 88,
              borderRadius: 10,
              overflow: "hidden",
              flexShrink: 0,
              background: album.cover_image?.dominant_color || "var(--gray-3)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--gray-8)",
            }}
          >
            {album.cover_image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={album.cover_image.thumbnail_url}
                alt=""
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              <FaImages size={28} />
            )}
          </Box>

          <Box style={{ flex: 1, minWidth: 220 }}>
            <Flex gap="2" align="center" wrap="wrap">
              <Heading size="5">{album.title}</Heading>
              <Badge variant="soft">{websiteTitle(album.department)}</Badge>
              <Badge color={album.status === "active" ? "green" : "gray"} variant="soft">
                {album.status === "active" ? "Published" : "Hidden"}
              </Badge>
              {Number(album.is_featured) === 1 && (
                <Badge color="amber" variant="soft">
                  Featured
                </Badge>
              )}
              {Number(album.allow_download ?? 1) === 0 && (
                <Badge color="red" variant="soft">
                  Downloads off
                </Badge>
              )}
              <VisibilityBadges album={album} onToggle={toggleAlbumPlatform} />
            </Flex>
            {album.status === "active" &&
              !flag(album.show_on_website) &&
              !flag(album.show_on_app) && (
                <Text as="div" size="1" color="amber" mt="1">
                  This album is active but hidden on both the website and the app, so no visitors
                  will see it.
                </Text>
              )}
            <Text as="div" size="2" color="gray" mt="1">
              {[formatDate(album.event_date), album.location].filter(Boolean).join(" · ") ||
                `/gallery/${album.slug}`}
            </Text>
            <Flex gap="4" mt="2" wrap="wrap">
              <Text size="2">
                <strong>{album.image_count ?? images.length}</strong> <Text color="gray">photos</Text>
              </Text>
              <Text size="2">
                <strong>{formatBytes(album.total_size)}</strong> <Text color="gray">storage</Text>
              </Text>
              {failedCount > 0 && (
                <Text size="2" color="red">
                  <strong>{failedCount}</strong> failed
                </Text>
              )}
            </Flex>
          </Box>

          <Flex gap="2" wrap="wrap" align="center">
            <Button size="3" onClick={() => setUploadOpen(true)}>
              <FaPlus /> Add Photos
            </Button>
            <Button size="3" variant="soft" color="gray" onClick={() => setShowDetails((s) => !s)}>
              <FaEdit /> Details
            </Button>
            <DropdownMenu.Root>
              <DropdownMenu.Trigger>
                <IconButton size="3" variant="soft" color="gray" aria-label="More">
                  <FaEllipsisV />
                </IconButton>
              </DropdownMenu.Trigger>
              <DropdownMenu.Content align="end">
                <DropdownMenu.Separator />
                <DropdownMenu.Item color="red" onSelect={deleteAlbum}>
                  <FaTrash /> Delete album
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Root>
          </Flex>
        </Flex>

        {showDetails && (
          <Box mt="4" pt="4" style={{ borderTop: "1px solid var(--gray-4)" }}>
            <AlbumForm
              album={album}
              token={access_token}
              onCancel={() => setShowDetails(false)}
              onSaved={() => {
                setShowDetails(false);
                fetchAlbum();
              }}
            />
          </Box>
        )}
      </Card>

      {/* UPLOAD WINDOW (always mounted so the queue survives closing it) */}
      <PhotoUploader
        albumId={album.id}
        albumTitle={album.title}
        token={access_token}
        limits={limits}
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        onUploaded={onUploaded}
        onIdle={onIdle}
      />

      {failedCount > 0 && (
        <Card variant="surface" mb="3" style={{ borderLeft: "3px solid var(--red-9)" }}>
          <Flex justify="between" align="center" gap="2" wrap="wrap">
            <Text size="2" color="red">
              {failedCount} photo{failedCount > 1 ? "s" : ""} failed processing and will not show
              correctly on the site.
            </Text>
            <Button
              size="1"
              color="red"
              variant="soft"
              disabled={busy}
              onClick={() =>
                regenerate(images.filter((img) => img.processing_status === "failed").map((img) => img.id))
              }
            >
              <FaRedo /> Regenerate all failed
            </Button>
          </Flex>
        </Card>
      )}

      {/* TOOLBAR (switches to bulk actions while photos are selected) */}
      <Box
        mb="3"
        style={{
          position: "sticky",
          top: 58,
          zIndex: 20,
          background: selected.size ? "var(--accent-3)" : "var(--color-panel-solid, #fff)",
          border: "1px solid var(--gray-4)",
          borderRadius: 10,
          padding: "8px 12px",
        }}
      >
        {selected.size > 0 ? (
          <Flex gap="2" align="center" wrap="wrap">
            <IconButton
              size="1"
              variant="ghost"
              onClick={() => setSelected(new Set())}
              aria-label="Clear selection"
            >
              <FaTimes />
            </IconButton>
            <Text size="2" weight="bold" mr="2">
              {selected.size} selected
            </Text>
            {selected.size < images.length && (
              <Button size="1" variant="ghost" onClick={() => setSelected(new Set(images.map((img) => img.id)))}>
                Select all {images.length}
              </Button>
            )}
            <Box style={{ flex: 1 }} />
            <Button size="2" variant="soft" disabled={busy} onClick={() => setVisibility(selectedIds, "active")}>
              <FaEye /> Show
            </Button>
            <Button size="2" variant="soft" disabled={busy} onClick={() => setVisibility(selectedIds, "inactive")}>
              <FaEyeSlash /> Hide
            </Button>
            <Button size="2" variant="soft" disabled={busy} onClick={openMove}>
              <FaFolderOpen /> Move
            </Button>
            <Button size="2" variant="soft" disabled={busy} onClick={() => regenerate(selectedIds)}>
              <FaRedo /> Regenerate
            </Button>
            <Button size="2" variant="soft" color="red" disabled={busy} onClick={() => removeImages(selectedIds)}>
              <FaTrash /> Delete
            </Button>
          </Flex>
        ) : (
          <Flex gap="3" align="center" wrap="wrap">
            <Text size="3" weight="bold">
              Photos
            </Text>
            <Text size="2" color="gray">
              {loadingImages ? "Loading..." : `${images.length}${isFiltered ? " shown" : ""}`}
              {busy && " · Saving..."}
            </Text>
            <Box style={{ flex: 1 }} />
            <SegmentedControl.Root value={status} onValueChange={setStatus} size="1">
              <SegmentedControl.Item value="all">All</SegmentedControl.Item>
              <SegmentedControl.Item value="active">Visible</SegmentedControl.Item>
              <SegmentedControl.Item value="inactive">Hidden</SegmentedControl.Item>
            </SegmentedControl.Root>
            <Select.Root value={processing} onValueChange={setProcessing} size="1">
              <Select.Trigger style={{ minWidth: 120 }} />
              <Select.Content>
                <Select.Item value="all">Any processing</Select.Item>
                <Select.Item value="ready">Ready</Select.Item>
                <Select.Item value="pending">Pending</Select.Item>
                <Select.Item value="failed">Failed</Select.Item>
              </Select.Content>
            </Select.Root>
            <DropdownMenu.Root>
              <DropdownMenu.Trigger>
                <Button size="1" variant="soft" color="gray" disabled={busy}>
                  <FaSort /> Sort <FaChevronDown size={10} />
                </Button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Content align="end">
                <DropdownMenu.Label>Rearrange all photos by</DropdownMenu.Label>
                {SORT_OPTIONS.map(([by, dir, label]) => (
                  <DropdownMenu.Item key={`${by}-${dir}`} onSelect={() => handleSort(by, dir)}>
                    {label}
                  </DropdownMenu.Item>
                ))}
              </DropdownMenu.Content>
            </DropdownMenu.Root>
            <SegmentedControl.Root value={tileSize} onValueChange={setTileSize} size="1">
              <SegmentedControl.Item value="small" aria-label="Small tiles">
                <FaTh />
              </SegmentedControl.Item>
              <SegmentedControl.Item value="large" aria-label="Large tiles">
                <FaThLarge />
              </SegmentedControl.Item>
            </SegmentedControl.Root>
          </Flex>
        )}
      </Box>

      {!selected.size && images.length > 1 && (
        <Text as="p" size="1" color="gray" mb="2">
          {isFiltered
            ? "Clear the filters to drag photos into a new order."
            : "Drag a photo by its handle to reorder · click a photo to edit · tick photos for bulk actions."}
        </Text>
      )}

      {/* GRID */}
      {loadingImages && images.length === 0 ? (
        <Card variant="surface">
          <Text as="div" align="center" color="gray" py="6">
            Loading photos...
          </Text>
        </Card>
      ) : images.length === 0 ? (
        <Card variant="surface">
          <Flex direction="column" align="center" gap="2" py="7">
            <FaImages size={40} color="var(--gray-8)" />
            <Text size="3" weight="bold">
              {isFiltered ? "No photos match these filters" : "No photos in this album yet"}
            </Text>
            {!isFiltered && (
              <>
                <Text size="2" color="gray">
                  Upload full-quality photos. Optimized copies are created automatically.
                </Text>
                <Button size="3" mt="2" onClick={() => setUploadOpen(true)}>
                  <FaPlus /> Add Photos
                </Button>
              </>
            )}
          </Flex>
        </Card>
      ) : (
        <SortablePhotoGrid
          images={images}
          coverId={coverId}
          selected={selected}
          onToggleSelect={toggleSelect}
          onReorder={handleReorder}
          onAction={onAction}
          dragDisabled={isFiltered || busy}
          minTile={tileSize === "large" ? 240 : 150}
        />
      )}

      {/* EDIT DRAWER */}
      {editing && (
        <PhotoEditDrawer
          image={editing}
          token={access_token}
          onClose={() => setEditing(null)}
          onSaved={(change) => {
            patchLocal([editing.id], change);
            if (isFiltered) fetchImages();
          }}
          onRegenerate={(img) => {
            setEditing(null);
            regenerate([img.id]);
          }}
        />
      )}

      {/* MOVE */}
      <Dialog.Root open={moveOpen} onOpenChange={setMoveOpen}>
        <Dialog.Content style={{ maxWidth: 420 }}>
          <Dialog.Title>Move {selected.size} photo{selected.size > 1 ? "s" : ""}</Dialog.Title>
          <Dialog.Description size="2" mb="3">
            Choose the album to move the selected photos to.
          </Dialog.Description>
          <Select.Root value={moveTarget} onValueChange={setMoveTarget}>
            <Select.Trigger placeholder="Select album..." style={{ width: "100%" }} />
            <Select.Content>
              {albums.map((a) => (
                <Select.Item key={a.id} value={String(a.id)}>
                  {a.title} ({websiteTitle(a.department)})
                </Select.Item>
              ))}
            </Select.Content>
          </Select.Root>
          <Flex justify="end" gap="3" mt="5">
            <Button variant="soft" color="gray" onClick={() => setMoveOpen(false)} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={moveSelected} disabled={busy || !moveTarget}>
              {busy ? "Moving..." : "Move"}
            </Button>
          </Flex>
        </Dialog.Content>
      </Dialog.Root>

      {/* CONFIRM */}
      <ConfirmDialog confirm={confirm} busy={busy} onClose={() => setConfirm(null)} />
    </Box>
  );
}

function ConfirmDialog({ confirm, busy, onClose }) {
  const [typed, setTyped] = useState("");
  useEffect(() => setTyped(""), [confirm]);

  return (
    <Dialog.Root open={Boolean(confirm)} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Content style={{ maxWidth: 440 }}>
        <Dialog.Title>{confirm?.title}</Dialog.Title>
        <Dialog.Description size="2" mb="3">
          {confirm?.body}
        </Dialog.Description>
        {confirm?.typeToConfirm && (
          <>
            <Text as="div" size="2" mb="1">
              Type <strong>DELETE</strong> to confirm:
            </Text>
            <TextField.Root value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="DELETE" />
          </>
        )}
        <Flex justify="end" gap="3" mt="5">
          <Button variant="soft" color="gray" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            color="red"
            disabled={busy || (confirm?.typeToConfirm && typed !== "DELETE")}
            onClick={async () => {
              await confirm.action();
              onClose();
            }}
          >
            {busy ? "Working..." : confirm?.label}
          </Button>
        </Flex>
      </Dialog.Content>
    </Dialog.Root>
  );
}
