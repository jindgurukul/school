/* eslint-disable react-hooks/set-state-in-effect -- data is loaded in effects */
"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertDialog,
  Badge,
  Box,
  Button,
  Card,
  Dialog,
  Flex,
  IconButton,
  Select,
  Spinner,
  Table,
  Text,
  TextArea,
  TextField,
} from "@radix-ui/themes";
import { Copy, Pencil, RefreshCw, Search, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import Pagination from "@/components/utils/Pagination";
import { WEBSITES } from "@/lib/constants";
import useAdminAccess from "@/lib/hooks/useAdminAccess";
import enquiriesServices from "@/lib/services/enquiriesServices";
import { formatDate } from "@/lib/services/galleryServices";

const LIMIT = 10;
const STATUSES = {
  new: { label: "New", color: "blue" },
  in_progress: { label: "In progress", color: "amber" },
  resolved: { label: "Resolved", color: "green" },
};

const StatusBadge = ({ status }) => (
  <Badge color={STATUSES[status]?.color || "gray"}>{STATUSES[status]?.label || status || "—"}</Badge>
);

// Keyed by department, so page, search and filters reset when switching site
export default function EnquiriesPage() {
  const { department } = useParams();
  return <DepartmentEnquiries key={department} department={department} />;
}

function DepartmentEnquiries({ department }) {
  const { access_token } = useAuth();
  const can = useAdminAccess();

  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");

  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const site = WEBSITES.find((w) => w.key === department || w.oldEnquiryKey === department);
  const isOld = site?.oldEnquiryKey === department;
  const title = site?.title || department;
  // The other list of this website: current <-> old enquiries
  const otherKey = isOld ? site.key : site?.oldEnquiryKey;

  // Search is sent 400ms after typing stops
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const requestId = useRef(0);
  const load = useCallback(async () => {
    if (!access_token) return;
    const id = ++requestId.current;
    setLoading(true);
    setError("");

    const filters = { department, page, limit: LIMIT };
    if (query) filters.search = query;
    if (status !== "all") filters.status = status;

    const res = await enquiriesServices.getEnquiries(filters, access_token);
    if (id !== requestId.current) return; // a newer request is running

    setRows(res.success ? res.data.data || [] : []);
    setTotal(res.success ? Number(res.data.count) || 0 : 0);
    setTotalPages(res.success ? res.data.total_pages || 1 : 1);
    if (!res.success) setError(res.error);
    setLoading(false);
  }, [access_token, department, page, query, status]);

  useEffect(() => {
    load();
  }, [load]);

  const copy = async (q) => {
    const text = ["name", "phone", "email", "subject", "message"]
      .filter((k) => q[k])
      .map((k) => `${k}: ${q[k]}`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied to clipboard");
    } catch {
      toast.error("Could not copy");
    }
  };

  const save = async () => {
    setBusy(true);
    const res = await enquiriesServices.updateEnquiry(
      { id: editing.id, status: editing.status, remark: editing.remark || "" },
      access_token,
    );
    setBusy(false);
    if (!res.success) return toast.error(res.error);
    toast.success("Enquiry updated");
    setEditing(null);
    load();
  };

  const remove = async () => {
    setBusy(true);
    const res = await enquiriesServices.deleteEnquiry({ id: deleteTarget.id }, access_token);
    setBusy(false);
    if (!res.success) return toast.error(res.error);
    toast.success("Enquiry deleted");
    setDeleteTarget(null);
    // Deleting the last row of a page moves back one page
    if (rows.length === 1 && page > 1) setPage(page - 1);
    else load();
  };

  const actions = (q) => (
    <Flex gap="1" justify="end">
      <IconButton size="1" variant="soft" color="gray" onClick={() => setEditing({ ...q })} aria-label="Edit" title="Edit">
        <Pencil size={14} />
      </IconButton>
      <IconButton size="1" variant="soft" color="green" onClick={() => copy(q)} aria-label="Copy" title="Copy">
        <Copy size={14} />
      </IconButton>
      <IconButton size="1" variant="soft" color="red" onClick={() => setDeleteTarget(q)} aria-label="Delete" title="Delete">
        <Trash2 size={14} />
      </IconButton>
    </Flex>
  );

  const details = (q) => (
    <>
      {q.subject && <Text as="div" size="2" weight="medium">{q.subject}</Text>}
      <Text as="div" size="2" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{q.message}</Text>
      {q.remark && <Text as="div" size="1" color="gray" mt="1">Remark: {q.remark}</Text>}
    </>
  );

  return (
    <Flex direction="column" gap="2">
      <Flex justify="between" align="center" gap="2">
        <h6 className="truncate font-semibold">
          {title} {isOld ? "Old Enquiries" : "Enquiries"} <span className="font-normal text-[var(--gray-11)]">({total})</span>
        </h6>
        <Flex gap="1" flexShrink="0">
          {otherKey && can(otherKey) && (
            <Button asChild size="1" variant="soft" color="gray">
              <Link href={`/admin/inquiries/${otherKey}`}>{isOld ? "Current enquiries" : "Old enquiries"}</Link>
            </Button>
          )}
          <IconButton size="1" variant="soft" color="gray" onClick={load} disabled={loading} aria-label="Refresh" title="Refresh">
            <RefreshCw size={13} />
          </IconButton>
        </Flex>
      </Flex>

      <Flex gap="1" wrap="wrap">
        <Box style={{ flex: "3 1 200px" }}>
          <TextField.Root
            size="1"
            placeholder="Search name, email, subject or message..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          >
            <TextField.Slot><Search size={12} /></TextField.Slot>
          </TextField.Root>
        </Box>
        <Box style={{ flex: "1 1 120px" }}>
          <Select.Root
            size="1"
            value={status}
            onValueChange={(v) => {
              setPage(1);
              setStatus(v);
            }}
          >
            <Select.Trigger style={{ width: "100%" }} aria-label="Status" />
            <Select.Content position="popper">
              <Select.Item value="all">All statuses</Select.Item>
              {Object.entries(STATUSES).map(([key, s]) => (
                <Select.Item key={key} value={key}>{s.label}</Select.Item>
              ))}
            </Select.Content>
          </Select.Root>
        </Box>
      </Flex>

      {loading ? (
        <Flex justify="center" align="center" gap="2" py="5">
          <Spinner size="2" /> <Text color="gray">Loading enquiries...</Text>
        </Flex>
      ) : error ? (
        <Text as="p" color="red" align="center" my="5">{error}</Text>
      ) : rows.length === 0 ? (
        <Text as="p" color="gray" align="center" my="5">No enquiries found.</Text>
      ) : (
        <>
          <div className="hidden lg:block">
            <Table.Root variant="ghost" size="1">
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeaderCell>Name</Table.ColumnHeaderCell>
                  <Table.ColumnHeaderCell>Contact</Table.ColumnHeaderCell>
                  <Table.ColumnHeaderCell>Message</Table.ColumnHeaderCell>
                  <Table.ColumnHeaderCell>Status</Table.ColumnHeaderCell>
                  <Table.ColumnHeaderCell>Date</Table.ColumnHeaderCell>
                  <Table.ColumnHeaderCell justify="end">Actions</Table.ColumnHeaderCell>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {rows.map((q) => (
                  <Table.Row key={q.id} align="center">
                    <Table.RowHeaderCell>
                      <Text as="div" weight="medium">{q.name}</Text>
                      {q.type && <Text as="div" size="1" color="gray">{q.type}</Text>}
                    </Table.RowHeaderCell>
                    <Table.Cell>
                      <Text as="div" size="1">{q.email}</Text>
                      <Text as="div" size="1" color="gray">{q.phone}</Text>
                    </Table.Cell>
                    <Table.Cell style={{ maxWidth: 360 }}>{details(q)}</Table.Cell>
                    <Table.Cell><StatusBadge status={q.status} /></Table.Cell>
                    <Table.Cell style={{ whiteSpace: "nowrap" }}>
                      <Text color="gray">{formatDate(q.created_at)}</Text>
                    </Table.Cell>
                    <Table.Cell>{actions(q)}</Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </div>

          <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:hidden">
            {rows.map((q) => (
              <Card key={q.id}>
                <Flex justify="between" gap="2" mb="1">
                  <Text size="2" weight="bold">{q.name}</Text>
                  <StatusBadge status={q.status} />
                </Flex>
                <Text as="div" size="1" color="gray" mb="2">{q.phone} · {q.email}</Text>
                {details(q)}
                <Flex justify="between" align="center" mt="2">
                  <Text size="1" color="gray">{formatDate(q.created_at)}</Text>
                  {actions(q)}
                </Flex>
              </Card>
            ))}
          </div>
          <Pagination totalPages={totalPages} currentPage={page} onPageChange={setPage} />
        </>
      )}

      <Dialog.Root open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <Dialog.Content maxWidth="450px">
          <Dialog.Title>Update enquiry</Dialog.Title>
          <Dialog.Description size="2" mb="4">Update the status and add notes for this enquiry.</Dialog.Description>
          {editing && (
            <Flex direction="column" gap="3">
              <Box>
                <Text as="div" size="2" mb="1" weight="bold">Status</Text>
                <Select.Root value={editing.status} onValueChange={(v) => setEditing((s) => ({ ...s, status: v }))}>
                  <Select.Trigger style={{ width: "100%" }} aria-label="Status" />
                  <Select.Content>
                    {Object.entries(STATUSES).map(([key, s]) => (
                      <Select.Item key={key} value={key}>{s.label}</Select.Item>
                    ))}
                  </Select.Content>
                </Select.Root>
              </Box>
              <label>
                <Text as="div" size="2" mb="1" weight="bold">Remark</Text>
                <TextArea
                  placeholder="Add internal notes..."
                  value={editing.remark || ""}
                  onChange={(e) => {
                    const { value } = e.target;
                    setEditing((s) => ({ ...s, remark: value }));
                  }}
                />
              </label>
            </Flex>
          )}
          <Flex gap="3" mt="4" justify="end">
            <Dialog.Close><Button variant="soft" color="gray">Cancel</Button></Dialog.Close>
            <Button onClick={save} loading={busy}>Save changes</Button>
          </Flex>
        </Dialog.Content>
      </Dialog.Root>

      <AlertDialog.Root open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialog.Content maxWidth="400px">
          <AlertDialog.Title>Delete enquiry</AlertDialog.Title>
          <AlertDialog.Description size="2">
            Delete the enquiry from <strong>{deleteTarget?.name}</strong>? This action cannot be undone.
          </AlertDialog.Description>
          <Flex gap="2" mt="4" justify="end">
            <AlertDialog.Cancel><Button variant="soft" color="gray">Cancel</Button></AlertDialog.Cancel>
            <Button color="red" onClick={remove} loading={busy}>Delete</Button>
          </Flex>
        </AlertDialog.Content>
      </AlertDialog.Root>
    </Flex>
  );
}
