/* eslint-disable react-hooks/set-state-in-effect -- data is loaded in effects */
"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Badge,
  Box,
  Button,
  Card,
  Dialog,
  DropdownMenu,
  Flex,
  Grid,
  Heading,
  IconButton,
  Select,
  Spinner,
  Text,
  TextField,
} from "@radix-ui/themes";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  FaDownload,
  FaEdit,
  FaEllipsisV,
  FaImages,
  FaPlus,
  FaSearch,
  FaStar,
  FaTrash,
} from "react-icons/fa";

import { useAuth } from "@/context/AuthContext";
import galleryServices, {
  errorOf,
  flag,
  formatBytes,
  formatDate,
  isOk,
} from "@/lib/services/galleryServices";
import SortableList, { DragHandle } from "@/components/admin/common/SortableList";
import { websiteTitle } from "@/lib/constants";
import useWebsiteFilter from "@/lib/hooks/useWebsiteFilter";
import { useAdminWebsites } from "@/context/AdminWebsitesContext";
import ChoiceButtons from "@/components/admin/common/ChoiceButtons";
import AlbumFormDialog from "@/components/admin/gallery/AlbumFormDialog";
import VisibilityBadges from "@/components/admin/gallery/VisibilityBadges";

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: CURRENT_YEAR - 2014 }, (_, i) => String(CURRENT_YEAR - i));

// Visibility filter → API query params
const VISIBILITY_FILTERS = {
  all: { label: "All platforms", params: {} },
  website_only: { label: "Website only", params: { show_on_website: 1, show_on_app: 0 } },
  app_only: { label: "App only", params: { show_on_website: 0, show_on_app: 1 } },
  hidden_website: { label: "Hidden on website", params: { show_on_website: 0 } },
  hidden_app: { label: "Hidden in app", params: { show_on_app: 0 } },
};

const VISIBILITY_OPTIONS = Object.entries(VISIBILITY_FILTERS).map(([key, { label }]) => ({ key, title: label }));
const STATUS_OPTIONS = [
  { key: "all", title: "All statuses" },
  { key: "active", title: "Active" },
  { key: "inactive", title: "Inactive" },
];

// The filter lives in ?visibility= so it survives refresh and back navigation
const readVisibilityParam = () => {
  if (typeof window === "undefined") return "all";
  const v = new URLSearchParams(window.location.search).get("visibility");
  return VISIBILITY_FILTERS[v] ? v : "all";
};

const StatCard = ({ label, value, sub, color }) => (
  <Card variant="surface">
    <Text as="div" size="1" color="gray">
      {label}
    </Text>
    <Text as="div" size="5" weight="bold" color={color}>
      {value}
    </Text>
    {sub && (
      <Text as="div" size="1" color="gray">
        {sub}
      </Text>
    )}
  </Card>
);

export default function GalleryAlbumsPage() {
  const { access_token } = useAuth();
  const router = useRouter();

  const [albums, setAlbums] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);

  const websites = useAdminWebsites();
  const websiteOptions = websites.length === 1 ? websites : [{ key: "all", title: "All websites" }, ...websites];
  const [website, setWebsite] = useWebsiteFilter();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [year, setYear] = useState("all");
  const [visibility, setVisibility] = useState(readVisibilityParam);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);

  // Drag-and-drop needs every album of a website, so only the website filter allows it
  const isFiltered =
    Boolean(query) || status !== "all" || year !== "all" || visibility !== "all";

  const fetchStats = useCallback(async () => {
    if (!access_token) return;
    const res = await galleryServices.getStats(access_token);
    if (isOk(res)) setStats(res.data?.data || res.data);
  }, [access_token]);

  const fetchAlbums = useCallback(async () => {
    if (!access_token || !website) return;
    setLoading(true);
    // Load everything on one page so drag-and-drop stays simple
    const res = await galleryServices.getAdminAlbums(
      {
        page: 1,
        limit: 500,
        sort_by: "sort_order",
        sort_dir: "asc",
        department: website === "all" ? "" : website,
        search: query,
        status: status === "all" ? "" : status,
        year: year === "all" ? "" : year,
        ...VISIBILITY_FILTERS[visibility].params,
      },
      access_token,
    );
    if (isOk(res)) {
      setAlbums(res.data?.data || []);
    } else {
      toast.error(errorOf(res, "Could not load albums"));
    }
    setLoading(false);
  }, [access_token, website, query, status, year, visibility]);

  useEffect(() => {
    fetchAlbums();
  }, [fetchAlbums]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const changeVisibility = (value) => {
    setVisibility(value);
    const url = new URL(window.location.href);
    if (value === "all") url.searchParams.delete("visibility");
    else url.searchParams.set("visibility", value);
    router.replace(`${url.pathname}${url.search}`, { scroll: false });
  };

  // Back/forward navigation restores the filter
  useEffect(() => {
    const onPop = () => setVisibility(readVisibilityParam());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const refresh = () => {
    fetchAlbums();
    fetchStats();
  };

  /* ================= REORDER (optimistic) ================= */
  const handleReorder = async (next) => {
    const previous = albums;
    setAlbums(next);
    setSavingOrder(true);
    const res = await galleryServices.reorderAlbums(
      next.map((a) => a.id),
      access_token,
    );
    setSavingOrder(false);
    if (!isOk(res)) {
      setAlbums(previous);
      toast.error(errorOf(res, "Could not save order"));
    }
  };

  /* ================= ACTIONS ================= */
  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (a) => {
    setEditing(a);
    setFormOpen(true);
  };

  const handleSaved = (id) => {
    // A new album is empty: go straight to it to upload photos
    if (!editing && id) {
      router.push(`/admin/gallery/${id}`);
      return;
    }
    refresh();
  };

  // Optimistic toggle of status / is_featured / allow_download / show_on_*
  const toggleField = async (a, field) => {
    let payload;
    if (field === "status") payload = { status: a.status === "active" ? "inactive" : "active" };
    else if (field.startsWith("show_on_")) payload = { [field]: !flag(a[field]) };
    else payload = { [field]: Number(a[field] ?? (field === "allow_download" ? 1 : 0)) ? 0 : 1 };

    const revert = Object.fromEntries(Object.keys(payload).map((k) => [k, a[k]]));
    setAlbums((list) => list.map((x) => (x.id === a.id ? { ...x, ...payload } : x)));
    const res = await galleryServices.updateAlbum({ id: a.id, ...payload }, access_token);
    if (!isOk(res)) {
      setAlbums((list) => list.map((x) => (x.id === a.id ? { ...x, ...revert } : x)));
      toast.error(errorOf(res, "Could not update album"));
    } else {
      fetchStats();
    }
  };

  const openDelete = (a) => {
    setDeleteConfirm("");
    setDeleteTarget(a);
  };

  const handleDelete = async () => {
    setDeleting(true);
    const res = await galleryServices.deleteAlbum(deleteTarget.id, access_token);
    setDeleting(false);
    if (!isOk(res)) {
      toast.error(errorOf(res, "Could not delete album"));
      return;
    }
    toast.success("Album deleted");
    setAlbums((list) => list.filter((x) => x.id !== deleteTarget.id));
    setDeleteTarget(null);
    fetchStats();
  };

  /* ================= ROW ================= */
  const renderRow = (a, index, { handleProps }) => (
    <Card variant="surface">
      <Flex align="center" gap="3">
        <DragHandle handleProps={handleProps} disabled={isFiltered || savingOrder} />

        <Text size="2" color="gray" style={{ width: 24, textAlign: "right" }}>
          {index + 1}
        </Text>

        <Box
          style={{
            width: 72,
            height: 56,
            borderRadius: 8,
            overflow: "hidden",
            background: a.cover_image?.dominant_color || "var(--gray-3)",
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--gray-8)",
          }}
        >
          {a.cover_image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={a.cover_image.thumbnail_url}
              alt=""
              loading="lazy"
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <FaImages />
          )}
        </Box>

        <Box style={{ flex: 1, minWidth: 0 }}>
          <Link
            href={`/admin/gallery/${a.id}`}
            style={{ textDecoration: "none", color: "inherit" }}
          >
            <Text as="div" weight="bold" size="3" truncate>
              {a.title}
            </Text>
          </Link>
          <Text as="div" size="1" color="gray" truncate>
            {[websiteTitle(a.department), formatDate(a.event_date), a.location, a.author_name && `by ${a.author_name}`]
              .filter(Boolean)
              .join(" · ")}
          </Text>
          <Flex gap="2" mt="1" wrap="wrap" align="center">
            <Text size="1" color="gray">
              {a.image_count || 0} photos · {formatBytes(a.total_size)}
            </Text>
            <Badge color={a.status === "active" ? "green" : "gray"} variant="soft">
              {(a.status || "").toUpperCase()}
            </Badge>
            {Number(a.is_featured) === 1 && (
              <Badge color="amber" variant="soft">
                <FaStar size={10} /> Featured
              </Badge>
            )}
            {Number(a.allow_download ?? 1) === 0 && (
              <Badge color="red" variant="soft">
                No downloads
              </Badge>
            )}
            <Text size="1" color="gray" ml="1">
              Visible on
            </Text>
            <VisibilityBadges album={a} onToggle={(field) => toggleField(a, field)} />
          </Flex>
        </Box>

        <Flex gap="2" align="center">
          <Button variant="soft" size="2" onClick={() => router.push(`/admin/gallery/${a.id}`)}>
            Photos
          </Button>
          <IconButton variant="soft" color="gray" onClick={() => openEdit(a)} aria-label="Edit">
            <FaEdit />
          </IconButton>
          <DropdownMenu.Root>
            <DropdownMenu.Trigger>
              <IconButton variant="soft" color="gray" aria-label="More">
                <FaEllipsisV />
              </IconButton>
            </DropdownMenu.Trigger>
            <DropdownMenu.Content align="end">
              <DropdownMenu.Item onSelect={() => toggleField(a, "status")}>
                {a.status === "active" ? "Hide (set inactive)" : "Publish (set active)"}
              </DropdownMenu.Item>
              <DropdownMenu.Item onSelect={() => toggleField(a, "is_featured")}>
                <FaStar /> {Number(a.is_featured) ? "Unfeature" : "Feature"}
              </DropdownMenu.Item>
              <DropdownMenu.Item onSelect={() => toggleField(a, "allow_download")}>
                <FaDownload />{" "}
                {Number(a.allow_download ?? 1) ? "Disable downloads" : "Allow downloads"}
              </DropdownMenu.Item>
              <DropdownMenu.Separator />
              <DropdownMenu.Item color="red" onSelect={() => openDelete(a)}>
                <FaTrash /> Delete
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        </Flex>
      </Flex>
    </Card>
  );

  return (
    <Box>
      {/* HEADER */}
      <Flex justify="between" align="center" mb="3" gap="3" wrap="wrap">
        <Box>
          <Heading size="3">
            Gallery Albums
            {savingOrder && <Spinner size="1" ml="2" style={{ display: "inline-block" }} />}
          </Heading>
        </Box>
        <Button onClick={openCreate}>
          <FaPlus /> New Album
        </Button>
      </Flex>

      {/* STATS */}
      {stats && website !== "all" && (
        <Text as="div" size="1" color="gray" mb="1">Totals for all your websites</Text>
      )}
      {stats && (
        <Grid columns={{ initial: "2", sm: "3", md: "5" }} gap="3" mb="4">
          <StatCard
            label="Albums"
            value={stats.albums ?? 0}
            sub={`${stats.active_albums ?? 0} active`}
          />
          <StatCard
            label="Photos"
            value={stats.images ?? 0}
            sub={`${stats.active_images ?? 0} active`}
          />
          <StatCard
            label="Failed processing"
            value={stats.failed_images ?? 0}
            color={Number(stats.failed_images) > 0 ? "red" : undefined}
          />
          <StatCard label="Downloads" value={stats.downloads ?? 0} />
          <StatCard
            label="Storage"
            value={formatBytes(
              Number(stats.original_storage_bytes || 0) + Number(stats.optimized_storage_bytes || 0),
            )}
            sub={`${formatBytes(stats.original_storage_bytes)} originals · ${formatBytes(
              stats.optimized_storage_bytes,
            )} optimized`}
          />
        </Grid>
      )}
      {stats?.image_processing && !stats.image_processing.available && (
        <Card variant="surface" mb="3" style={{ borderLeft: "3px solid var(--red-9)" }}>
          <Text size="2" color="red">
            Image processing is not available on the server, so uploads cannot be optimized.
          </Text>
        </Card>
      )}

      {/* FILTERS */}
      <Flex direction="column" gap="2" mb="3">
        <ChoiceButtons compact label="Website" options={websiteOptions} value={website || "all"} onChange={setWebsite} />
        <Flex gap="2" wrap="wrap" style={{ columnGap: 20 }}>
          <ChoiceButtons compact label="Status" options={STATUS_OPTIONS} value={status} onChange={setStatus} />
          <ChoiceButtons compact label="Visibility" options={VISIBILITY_OPTIONS} value={visibility} onChange={changeVisibility} />
        </Flex>
      </Flex>
      <Flex gap="3" mb="3" wrap="wrap">
        <TextField.Root
          placeholder="Search albums..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ minWidth: 240 }}
        >
          <TextField.Slot>
            <FaSearch size={12} />
          </TextField.Slot>
        </TextField.Root>
        <Select.Root value={year} onValueChange={setYear}>
          <Select.Trigger style={{ minWidth: 110 }} />
          <Select.Content>
            <Select.Item value="all">All years</Select.Item>
            {YEARS.map((y) => (
              <Select.Item key={y} value={y}>
                {y}
              </Select.Item>
            ))}
          </Select.Content>
        </Select.Root>
      </Flex>

      {/* LIST */}
      {loading && albums.length === 0 ? (
        <Card variant="surface">
          <Text as="div" align="center" color="gray" py="4">
            Loading albums...
          </Text>
        </Card>
      ) : albums.length === 0 ? (
        <Card variant="surface">
          <Text as="div" align="center" color="gray" py="4">
            {isFiltered ? "No albums match your filters." : "No albums yet. Create your first one."}
          </Text>
        </Card>
      ) : (
        <SortableList
          items={albums}
          onReorder={handleReorder}
          renderItem={renderRow}
          disabled={isFiltered || savingOrder}
        />
      )}

      {/* CREATE / EDIT */}
      <AlbumFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        album={editing}
        token={access_token}
        defaultWebsite={website === "all" ? "" : website || ""}
        onSaved={handleSaved}
      />

      {/* DELETE */}
      <Dialog.Root open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <Dialog.Content style={{ maxWidth: 440 }}>
          <Dialog.Title>Delete Album</Dialog.Title>
          <Dialog.Description size="2" mb="3">
            This permanently deletes <strong>{deleteTarget?.title}</strong> and all{" "}
            <strong>{deleteTarget?.image_count || 0} photos</strong> in it, including the original
            files. This cannot be undone.
          </Dialog.Description>
          <Text as="div" size="2" mb="1">
            Type <strong>DELETE</strong> to confirm:
          </Text>
          <TextField.Root
            value={deleteConfirm}
            onChange={(e) => setDeleteConfirm(e.target.value)}
            placeholder="DELETE"
          />
          <Flex justify="end" gap="3" mt="5">
            <Button variant="soft" color="gray" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button
              color="red"
              onClick={handleDelete}
              disabled={deleting || deleteConfirm !== "DELETE"}
            >
              {deleting ? "Deleting..." : "Delete Album"}
            </Button>
          </Flex>
        </Dialog.Content>
      </Dialog.Root>
    </Box>
  );
}
