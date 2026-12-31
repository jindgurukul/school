/* eslint-disable react-hooks/set-state-in-effect -- data is loaded in effects */
"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Badge, Box, Button, Card, Flex, Grid, Skeleton, Table, Text } from "@radix-ui/themes";
import {
  LuCalendarDays,
  LuChevronRight,
  LuImages,
  LuInbox,
  LuRefreshCw,
  LuUsers,
} from "react-icons/lu";
import { useAuth } from "@/context/AuthContext";
import { useAdminWebsites } from "@/context/AdminWebsitesContext";
import useAdminAccess from "@/lib/hooks/useAdminAccess";
import { websiteTitle } from "@/lib/constants";
import enquiriesServices from "@/lib/services/enquiriesServices";
import eventServices from "@/lib/services/eventServices";
import galleryServices, { formatBytes, formatDate } from "@/lib/services/galleryServices";
import userServices from "@/lib/services/userServices";

const EVENT_COLORS = { published: "green", draft: "gray", archived: "amber" };

const StatCard = ({ icon: Icon, label, value, sub, href, state }) => (
  <Card asChild>
    <Link href={href}>
      <Flex align="center" gap="3">
        <Flex
          align="center"
          justify="center"
          flexShrink="0"
          style={{ width: 40, height: 40, borderRadius: 10, background: "var(--accent-a3)", color: "var(--accent-11)" }}
        >
          <Icon size={20} />
        </Flex>
        <Box minWidth="0">
          <Text as="div" size="1" color="gray">{label}</Text>
          <Skeleton loading={state === undefined}>
            <Text as="div" size="5" weight="bold">{state === null ? "—" : value}</Text>
          </Skeleton>
          <Text as="div" size="1" color={state === null ? "red" : "gray"} truncate>
            {state === null ? "Could not load" : sub}
          </Text>
        </Box>
      </Flex>
    </Link>
  </Card>
);

const Panel = ({ title, href, state, empty, children }) => (
  <Card>
    <Flex justify="between" align="center" mb="2">
      <Text size="2" weight="bold">{title}</Text>
      {href && (
        <Button asChild size="1" variant="ghost" color="gray">
          <Link href={href}>View <LuChevronRight /></Link>
        </Button>
      )}
    </Flex>
    {state === undefined ? (
      <Skeleton height="160px" />
    ) : state === null || state.rows.length === 0 ? (
      <Text as="div" align="center" size="2" color="gray" my="6">
        {state === null ? "Could not load" : empty}
      </Text>
    ) : (
      children
    )}
  </Card>
);

export default function AdminDashboard() {
  const { user, access_token } = useAuth();
  const can = useAdminAccess();
  // Per section: undefined = loading, null = failed
  const [data, setData] = useState({});

  // Enquiries need only the website key; events and gallery need their own key too
  const websites = useAdminWebsites();
  const showEvents = can("events-view") && websites.length > 0;
  const showGallery = can("gallery") && websites.length > 0;

  const load = useCallback(() => {
    if (!access_token) return;
    setData({});

    const run = async (key, request, pick) => {
      const res = await request;
      setData((prev) => ({ ...prev, [key]: res.success ? pick(res.data) : null }));
    };
    const list = (body) => ({ rows: body.data || [], count: Number(body.count) || 0 });

    if (can("users-view")) {
      run("users", userServices.getUsers({ page: 1, limit: 1 }, access_token), list);
    }
    if (showEvents) {
      run("events", eventServices.getAdminEvents({ page: 1, limit: 5 }, access_token), list);
    }
    if (showGallery) {
      run("gallery", galleryServices.getStats(access_token), (body) => body.data || {});
    }
    websites.forEach(({ key }) => {
      const base = { department: key, page: 1 };
      run(`enquiries:${key}`, enquiriesServices.getEnquiries({ ...base, limit: 5 }, access_token), list);
      run(`new:${key}`, enquiriesServices.getEnquiries({ ...base, limit: 1, status: "new" }, access_token), list);
    });
  }, [access_token, can, websites, showEvents, showGallery]);

  useEffect(() => {
    load();
  }, [load]);

  const { users, events, gallery } = data;

  // Latest 5 enquiries across the sites this admin can see
  const siteLists = websites.map((d) => ({ ...d, state: data[`enquiries:${d.key}`] }));
  const loaded = siteLists.filter((d) => d.state);
  const recent = siteLists.some((d) => d.state === undefined)
    ? undefined
    : loaded.length === 0
      ? null
      : {
          rows: loaded
            .flatMap((d) => d.state.rows.map((q) => ({ ...q, site: d })))
            .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
            .slice(0, 5),
        };
  const failedSites = recent ? siteLists.filter((d) => d.state === null).map((d) => d.title) : [];
  const hasAny = can("users-view") || websites.length > 0;

  return (
    <Flex direction="column" gap="3">
      <Flex justify="between" align="center" gap="2">
        <Box>
          <Text as="div" size="4" weight="bold">Welcome, {user?.name}</Text>
          <Text as="div" size="1" color="gray">Overview of the Gurukul Vidyapeeth website</Text>
        </Box>
        <Button size="1" variant="soft" color="gray" onClick={load}>
          <LuRefreshCw size={13} /> Refresh
        </Button>
      </Flex>

      {!hasAny && (
        <Card>
          <Text size="2" color="gray">
            Your account has no website or module access yet. Ask a super admin to enable permissions for you.
          </Text>
        </Card>
      )}

      <Grid columns={{ initial: "1", xs: "2", lg: websites.length > 1 ? "3" : "4" }} gap="3">
        {siteLists.map(({ key, title, state }) => (
          <StatCard
            key={key} icon={LuInbox} label={`${title} enquiries`} href={`/admin/inquiries/${key}`} state={state}
            value={state?.count} sub={data[`new:${key}`] ? `${data[`new:${key}`].count} new` : " "}
          />
        ))}
        {showEvents && (
          <StatCard icon={LuCalendarDays} label="Events" href="/admin/events" state={events} value={events?.count} sub={websites.map((w) => w.title).join(", ")} />
        )}
        {showGallery && (
          <StatCard
            icon={LuImages} label="Photos" href="/admin/gallery" state={gallery}
            value={gallery?.images ?? 0}
            sub={`${gallery?.albums ?? 0} albums · ${formatBytes(gallery?.original_storage_bytes)}`}
          />
        )}
        {can("users-view") && (
          <StatCard icon={LuUsers} label="Users" href="/admin/users" state={users} value={users?.count} sub="Registered accounts" />
        )}
      </Grid>

      <Grid columns={{ initial: "1", lg: "2" }} gap="3">
        {websites.length > 0 && (
          <Panel title="Recent enquiries" href={websites.length === 1 ? `/admin/inquiries/${websites[0].key}` : ""} state={recent} empty="No enquiries yet">
            {failedSites.length > 0 && (
              <Text as="div" size="1" color="red" mb="1">Could not load: {failedSites.join(", ")}</Text>
            )}
            <Table.Root size="1">
              <Table.Body>
                {recent?.rows.map((q) => (
                  <Table.Row key={q.id} align="center">
                    <Table.RowHeaderCell>
                      <Text as="div" weight="medium">{q.name}</Text>
                      <Text as="div" size="1" color="gray">{q.phone}</Text>
                    </Table.RowHeaderCell>
                    <Table.Cell>
                      <Text as="div" color="gray">{q.subject || q.type || "—"}</Text>
                      <Text size="1" asChild>
                        <Link href={`/admin/inquiries/${q.site.key}`}>{q.site.title}</Link>
                      </Text>
                    </Table.Cell>
                    <Table.Cell justify="end" style={{ whiteSpace: "nowrap" }}>
                      <Text size="1" color="gray">{formatDate(q.created_at)}</Text>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </Panel>
        )}

        {showEvents && (
          <Panel title="Latest events" href="/admin/events" state={events} empty="No events yet">
            <Table.Root size="1">
              <Table.Body>
                {events?.rows.map((ev) => (
                  <Table.Row key={ev.id} align="center">
                    <Table.RowHeaderCell>
                      <Text as="div" weight="medium">{ev.title}</Text>
                      <Text as="div" size="1" color="gray">{websiteTitle(ev.department)}</Text>
                    </Table.RowHeaderCell>
                    <Table.Cell style={{ whiteSpace: "nowrap" }}>
                      <Text size="1" color="gray">{formatDate(ev.start_date)}</Text>
                    </Table.Cell>
                    <Table.Cell justify="end">
                      <Badge color={EVENT_COLORS[ev.status] || "gray"} style={{ textTransform: "capitalize" }}>
                        {ev.status}
                      </Badge>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </Panel>
        )}
      </Grid>
    </Flex>
  );
}
