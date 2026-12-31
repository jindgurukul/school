/* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps -- data is loaded in effects */
"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  AlertDialog,
  Avatar,
  Badge,
  Box,
  Button,
  Card,
  Flex,
  IconButton,
  Select,
  Spinner,
  Table,
  Text,
  TextField,
} from "@radix-ui/themes";
import {
  CalendarDays,
  FilterX,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";

import eventServices from "@/lib/services/eventServices";
import { useAuth } from "@/context/AuthContext";
import useAdminAccess from "@/lib/hooks/useAdminAccess";
import { conf } from "@/lib/conf";
import { websiteTitle } from "@/lib/constants";
import useWebsiteFilter from "@/lib/hooks/useWebsiteFilter";
import WebsiteSelect from "@/components/admin/common/WebsiteSelect";
import Pagination from "@/components/utils/Pagination";

const LIMIT_OPTIONS = [10, 20, 50, 100];

const STATUS_COLORS = {
  published: "green",
  draft: "gray",
  archived: "amber",
};

const imageUrl = (file) => (file ? `${conf.uploadsURL}/events/${file}` : "");

export default function AdminEvents() {
  const { access_token } = useAuth();
  const router = useRouter();
  const can = useAdminAccess();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [website, setWebsite] = useWebsiteFilter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");

  // Pagination
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Delete dialog
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Server-side pagination: totals for the current filters, from the API.
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Search is sent to the API 400ms after typing stops.
  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  // Ignore responses that arrive after a newer request was made.
  const requestId = useRef(0);

  const loadEvents = async () => {
    const id = ++requestId.current;
    setLoading(true);

    const filters = { page, limit };
    if (website !== "all") filters.department = website;
    if (debouncedSearch) filters.search = debouncedSearch;
    if (statusFilter !== "all") filters.status = statusFilter;
    if (dateFilter) filters.start_date = dateFilter;

    const res = await eventServices.getAdminEvents(filters, access_token);
    if (id !== requestId.current) return;

    if (res.success) {
      const body = res.data || {};
      let rows = body.data || [];
      // count = rows matching the filters; total_events = all events.
      const count = Number(body.count ?? body.total ?? body.total_events ?? rows.length);

      // Safety net: if the API ever ignores page/limit, page the rows here.
      if (rows.length > limit) {
        rows = rows.slice((page - 1) * limit, page * limit);
      }

      setEvents(rows);
      setTotal(count);
      setTotalPages(
        Math.max(1, Number(body.total_pages) || Math.ceil(count / limit)),
      );
    } else {
      setEvents([]);
      setTotal(0);
      setTotalPages(1);
      toast.error(res.error || "Failed to load events");
    }
    setLoading(false);
  };

  useEffect(() => {
    if (access_token && website) loadEvents();
  }, [access_token, website, page, limit, debouncedSearch, statusFilter, dateFilter]);

  // New filters start from page 1.
  useEffect(() => {
    setPage(1);
  }, [website, debouncedSearch, statusFilter, dateFilter, limit]);

  const hasFilters = search || statusFilter !== "all" || dateFilter;

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setDateFilter("");
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);

    const res = await eventServices.deleteEvent(
      { id: deleteTarget.id },
      access_token,
    );

    if (res.success) {
      toast.success("Event deleted");
      // Deleting the last row of a page moves back one page.
      if (events.length === 1 && page > 1) setPage(page - 1);
      else loadEvents();
    } else {
      toast.error(res.error || "Failed to delete event");
    }

    setDeleting(false);
    setDeleteTarget(null);
  };

  const StatusBadge = ({ status }) => (
    <Badge
      color={STATUS_COLORS[status] || "gray"}
      variant="soft"
      style={{ textTransform: "capitalize" }}
    >
      {status || "—"}
    </Badge>
  );

  const Actions = ({ event }) => (
    <Flex gap="1" justify="end">
      {can("events-edit") && (
      <IconButton size="1" variant="soft" color="gray" asChild title="Edit">
        <Link href={`/admin/events/${event.id}`}>
          <Pencil size={14} />
        </Link>
      </IconButton>
      )}
      {can("events-delete") && (
      <IconButton
        size="1"
        variant="soft"
        color="red"
        title="Delete"
        onClick={() => setDeleteTarget(event)}
      >
        <Trash2 size={14} />
      </IconButton>
      )}
    </Flex>
  );

  return (
    <Flex direction="column" gap="2">
      {/* HEADER: title left, actions right — never wraps */}
      <Flex justify="between" align="center" gap="2" wrap="nowrap">
        <Box flexGrow="1" minWidth="0">
          <h6 className="mb-0 font-semibold truncate">
            Manage Events{" "}
            <span className="text-[var(--gray-11)] font-normal">({(total ?? 0).toLocaleString()})</span>
          </h6>
        </Box>

        <Flex gap="1" align="center" flexShrink="0">
          <IconButton
            size="1"
            variant="soft"
            color="gray"
            onClick={loadEvents}
            title="Refresh"
            aria-label="Refresh events"
            disabled={loading}
          >
            <RefreshCw size={13} />
          </IconButton>

          {can("events-create") && (
          <Button
            size="1"
            onClick={() => router.push("/admin/events/new")}
            title="Add Event"
            aria-label="Add Event"
          >
            <Plus size={13} />
            <span className="hidden sm:inline">Add Event</span>
          </Button>
          )}
        </Flex>
      </Flex>

      {/* FILTERS: full-width flex bar, items grow/shrink and wrap */}
      <Flex gap="1" align="center" wrap="wrap" width="100%">
        <Box style={{ flex: "2 1 180px", minWidth: 0 }}>
          <TextField.Root
            size="1"
            placeholder="Search by title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          >
            <TextField.Slot>
              <Search size={12} />
            </TextField.Slot>
          </TextField.Root>
        </Box>

        <Box style={{ flex: "1 1 130px", minWidth: 0 }}>
          <WebsiteSelect allowAll size="1" value={website || "all"} onChange={setWebsite} />
        </Box>

        <Box style={{ flex: "1 1 120px", minWidth: 0 }}>
          <Select.Root
            size="1"
            value={statusFilter}
            onValueChange={setStatusFilter}
          >
            <Select.Trigger style={{ width: "100%" }} />
            <Select.Content position="popper">
              <Select.Item value="all">All statuses</Select.Item>
              <Select.Item value="published">Published</Select.Item>
              <Select.Item value="draft">Draft</Select.Item>
              <Select.Item value="archived">Archived</Select.Item>
            </Select.Content>
          </Select.Root>
        </Box>

        <Box style={{ flex: "1 1 130px", minWidth: 0 }}>
          <TextField.Root
            size="1"
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            title="Start date"
          />
        </Box>

        <Box style={{ flex: "0 1 100px", minWidth: 0 }}>
          <Select.Root
            size="1"
            value={String(limit)}
            onValueChange={(v) => setLimit(Number(v))}
          >
            <Select.Trigger title="Rows per page" style={{ width: "100%" }} />
            <Select.Content position="popper">
              {LIMIT_OPTIONS.map((n) => (
                <Select.Item key={n} value={String(n)}>
                  {n} / page
                </Select.Item>
              ))}
            </Select.Content>
          </Select.Root>
        </Box>

        {hasFilters && (
          <IconButton
            size="1"
            variant="soft"
            color="gray"
            onClick={resetFilters}
            title="Reset filters"
            aria-label="Reset filters"
          >
            <FilterX size={14} />
          </IconButton>
        )}
      </Flex>

      {/* CONTENT */}
      {loading ? (
        <Flex justify="center" align="center" gap="2" py="5">
          <Spinner size="2" />
          <Text color="gray">Loading events...</Text>
        </Flex>
      ) : events.length === 0 ? (
        <Flex direction="column" align="center" gap="1" py="5">
          <Text weight="medium">No events found</Text>
          <Text size="2" color="gray">
            {hasFilters
              ? "Try changing the filters."
              : "Create your first event to get started."}
          </Text>
        </Flex>
      ) : (
        <>
          {/* DESKTOP TABLE (≥992px; the sidebar takes 240px next to it) */}
          <div className="hidden lg:block" style={{ overflowX: "auto" }}>
            <Table.Root variant="ghost" size="1">
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeaderCell>Event</Table.ColumnHeaderCell>
                  <Table.ColumnHeaderCell>Website</Table.ColumnHeaderCell>
                  <Table.ColumnHeaderCell style={{ whiteSpace: "nowrap" }}>Start Date</Table.ColumnHeaderCell>
                  <Table.ColumnHeaderCell className="hidden xl:table-cell">Location</Table.ColumnHeaderCell>
                  <Table.ColumnHeaderCell>Status</Table.ColumnHeaderCell>
                  <Table.ColumnHeaderCell justify="end">
                    Actions
                  </Table.ColumnHeaderCell>
                </Table.Row>
              </Table.Header>

              <Table.Body>
                {events.map((event) => (
                  <Table.Row key={event.id} align="center">
                    <Table.RowHeaderCell style={{ maxWidth: 460 }}>
                      <Flex align="center" gap="3" style={{ minWidth: 0 }}>
                        <Avatar
                          src={imageUrl(event.cover_image_url)}
                          fallback={event.title?.[0] || "E"}
                          radius="medium"
                          size="2"
                          style={{ flexShrink: 0 }}
                        />
                        <Box style={{ minWidth: 0 }}>
                          <Text as="div" weight="medium" truncate title={event.title}>
                            {event.title}
                          </Text>
                          {/* location moves here when its column is hidden */}
                          {event.location_name && (
                            <Text as="div" size="1" color="gray" truncate className="xl:hidden">
                              {event.location_name}
                            </Text>
                          )}
                        </Box>
                      </Flex>
                    </Table.RowHeaderCell>
                    <Table.Cell style={{ whiteSpace: "nowrap" }}>
                      <Text color="gray">{websiteTitle(event.department)}</Text>
                    </Table.Cell>
                    <Table.Cell style={{ whiteSpace: "nowrap" }}>
                      <Text color="gray">{event.start_date || "—"}</Text>
                    </Table.Cell>
                    <Table.Cell className="hidden xl:table-cell">
                      <Text color="gray">{event.location_name || "—"}</Text>
                    </Table.Cell>
                    <Table.Cell>
                      <StatusBadge status={event.status} />
                    </Table.Cell>
                    <Table.Cell justify="end">
                      <Actions event={event} />
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </div>

          {/* CARDS (<992px): 2 per row on tablets, 1 on phones */}
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:hidden">
            {events.map((event) => (
              <div key={event.id}>
              <Card size="1" style={{ height: "100%" }}>
                <Flex gap="3" align="start">
                  <Avatar
                    src={imageUrl(event.cover_image_url)}
                    fallback={event.title?.[0] || "E"}
                    radius="medium"
                    size="4"
                  />
                  <Flex direction="column" gap="1" style={{ minWidth: 0, flex: 1 }}>
                    <Flex justify="between" align="start" gap="2">
                      <Text
                        weight="medium"
                        size="2"
                        title={event.title}
                        style={{
                          minWidth: 0,
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {event.title}
                      </Text>
                      <Box style={{ flexShrink: 0 }}>
                        <StatusBadge status={event.status} />
                      </Box>
                    </Flex>
                    <Flex align="center" gap="1">
                      <CalendarDays size={12} color="var(--gray-9)" />
                      <Text size="1" color="gray">
                        {event.start_date || "—"} · {websiteTitle(event.department)}
                      </Text>
                    </Flex>
                    <Flex justify="between" align="center" gap="2">
                      <Flex align="center" gap="1" style={{ minWidth: 0 }}>
                        <MapPin size={12} color="var(--gray-9)" style={{ flexShrink: 0 }} />
                        <Text size="1" color="gray" truncate>
                          {event.location_name || "—"}
                        </Text>
                      </Flex>
                      <Actions event={event} />
                    </Flex>
                  </Flex>
                </Flex>
              </Card>
              </div>
            ))}
          </div>

          <Flex justify="between" align="center" gap="2" wrap="wrap">
            <Text size="1" color="gray">
              Showing {(page - 1) * limit + 1}–
              {(page - 1) * limit + events.length} of {total}
            </Text>
            <Pagination
              className=""
              onPageChange={setPage}
              totalPages={totalPages}
              currentPage={page}
            />
          </Flex>
        </>
      )}


      {/* DELETE CONFIRMATION */}
      <AlertDialog.Root
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialog.Content maxWidth="400px">
          <AlertDialog.Title>Delete event</AlertDialog.Title>
          <AlertDialog.Description size="2">
            Delete <strong>{deleteTarget?.title}</strong>? This action cannot be
            undone.
          </AlertDialog.Description>
          <Flex gap="2" mt="4" justify="end">
            <AlertDialog.Cancel>
              <Button variant="soft" color="gray">
                Cancel
              </Button>
            </AlertDialog.Cancel>
            <Button color="red" onClick={handleDelete} loading={deleting}>
              Delete
            </Button>
          </Flex>
        </AlertDialog.Content>
      </AlertDialog.Root>
    </Flex>
  );
}
