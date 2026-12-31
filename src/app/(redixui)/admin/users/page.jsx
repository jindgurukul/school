/* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps -- data is loaded in effects */
"use client";

import React, { useEffect, useState } from "react";
import {
  Table,
  Flex,
  Text,
  Button,
  Spinner,
  TextField,
  Select,
  Avatar,
  Card,
  Badge,
  Box,
} from "@radix-ui/themes";
import { FaSearch } from "react-icons/fa";
import userServices from "@/lib/services/userServices";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import Pagination from "@/components/utils/Pagination";

const UsersPage = () => {
  const { access_token } = useAuth();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");

  const fetchUsers = async () => {
    setLoading(true);
    setError("");

    const response = await userServices.getUsers(
      {
        limit,
        page,
        search,
        role: role === "all" ? "" : role,
      },
      access_token,
    );

    if (response.success) {
      setUsers(response.data?.data || []);
      setTotalPages(response.data?.total_pages || 1);
    } else {
      setError(response.error || "Failed to load users");
    }

    setLoading(false);
  };

  useEffect(() => {
    if (access_token) fetchUsers();
  }, [page, search, role, limit, access_token]);

  return (
    <Flex direction="column" gap="2" style={{ width: "100%" }}>
      {/* HEADER + FILTERS: title, then a full-width flex bar whose items grow/shrink and wrap */}
      <Flex direction="column" gap="1">
        <Text size="2" weight="bold" truncate>
          Users Management
        </Text>

        <Flex gap="1" wrap="wrap" align="center" width="100%">
          {/* SEARCH */}
          <Box style={{ flex: "3 1 200px", minWidth: 0 }}>
            <TextField.Root
              placeholder="Search..."
              size="1"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
            >
              <TextField.Slot>
                <FaSearch size={10} />
              </TextField.Slot>
            </TextField.Root>
          </Box>

          {/* ROLE FILTER */}
          <Box style={{ flex: "1 1 120px", minWidth: 0 }}>
            <Select.Root
              size="1"
              value={role}
              onValueChange={(val) => {
                setPage(1);
                setRole(val);
              }}
            >
              <Select.Trigger style={{ width: "100%" }} />
              <Select.Content position="popper">
                <Select.Item value="all">All Roles</Select.Item>
                <Select.Item value="user">User</Select.Item>
                <Select.Item value="admin">Admin</Select.Item>
                <Select.Item value="superadmin">Super Admin</Select.Item>
              </Select.Content>
            </Select.Root>
          </Box>

          {/* PER PAGE */}
          <Box style={{ flex: "0 1 100px", minWidth: 0 }}>
            <Select.Root
              size="1"
              value={String(limit)}
              onValueChange={(val) => {
                setPage(1);
                setLimit(Number(val));
              }}
            >
              <Select.Trigger title="Rows per page" style={{ width: "100%" }} />
              <Select.Content position="popper">
                <Select.Item value="10">10 / page</Select.Item>
                <Select.Item value="20">20 / page</Select.Item>
                <Select.Item value="50">50 / page</Select.Item>
                <Select.Item value="100">100 / page</Select.Item>
              </Select.Content>
            </Select.Root>
          </Box>
        </Flex>
      </Flex>

      {/* LOADING */}
      {loading && (
        <Flex justify="center" align="center" style={{ padding: "2rem" }}>
          <Spinner size="3" /> &nbsp; Loading users...
        </Flex>
      )}

      {/* ERROR */}
      {error && (
        <Text color="red" size="2">
          {error}
        </Text>
      )}

      {!loading && !error && (
        <>
          {/* ================= DESKTOP TABLE ================= */}
          <div className="hidden md:block">
            <Table.Root variant="ghost" size="1">
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeaderCell>User</Table.ColumnHeaderCell>
                  <Table.ColumnHeaderCell>Email</Table.ColumnHeaderCell>
                  <Table.ColumnHeaderCell>Role</Table.ColumnHeaderCell>
                  <Table.ColumnHeaderCell>Status</Table.ColumnHeaderCell>
                  <Table.ColumnHeaderCell align="right">
                    Action
                  </Table.ColumnHeaderCell>
                </Table.Row>
              </Table.Header>

              <Table.Body>
                {users.map((user) => (
                  <Table.Row key={user.id}>
                    {/* USER */}
                    <Table.Cell>
                      <Flex align="center" gap="2">
                        <Avatar
                          src={user.avatar || ""}
                          fallback={user.name?.[0]}
                          size="2"
                          radius="full"
                        />
                        <Flex direction="column">
                          <Text size="2" weight="medium">
                            {user.name}
                          </Text>
                          <Text size="1" color="gray">
                            ID: {user.id}
                          </Text>
                        </Flex>
                      </Flex>
                    </Table.Cell>

                    {/* EMAIL */}
                    <Table.Cell>
                      <Text size="2">{user.email}</Text>
                    </Table.Cell>

                    {/* ROLE FIX */}
                    <Table.Cell>
                      <Badge
                        color={user.role === "superadmin" ? "blue" : "gray"}
                      >
                        {user.role}
                      </Badge>
                    </Table.Cell>

                    {/* STATUS */}
                    <Table.Cell>
                      <Badge color={user.is_verified ? "green" : "red"}>
                        {user.is_verified ? "Verified" : "Not Verified"}
                      </Badge>
                    </Table.Cell>

                    {/* ACTION */}
                    <Table.Cell align="right">
                      <Link href={`/admin/users/${user.id}`}>
                        <Button size="1" variant="soft">
                          View
                        </Button>
                      </Link>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </div>

          {/* ================= MOBILE ================= */}
          <div className="block md:hidden">
            <div className="grid grid-cols-1 gap-2">
              {users.map((user) => (
                <div key={user.id}>
                  <Card>
                    <Flex justify="between" align="center">
                      <Flex align="center" gap="3">
                        <Avatar
                          src={user.avatar || ""}
                          fallback={user.name?.[0]}
                          size="3"
                          radius="full"
                        />

                        <Flex direction="column">
                          <Text size="2" weight="medium">
                            {user.name}
                          </Text>
                          <Text size="1" color="gray">
                            {user.email}
                          </Text>
                          <Flex gap="1" mt="1">
                            <Badge
                              color={
                                user.role === "superadmin" ? "blue" : "gray"
                              }
                            >
                              {user.role}
                            </Badge>
                            <Badge color={user.is_verified ? "green" : "red"}>
                              {user.is_verified ? "Verified" : "Not Verified"}
                            </Badge>
                          </Flex>
                        </Flex>
                      </Flex>

                      <Link href={`/admin/users/${user.id}`}>
                        <Button size="1">View</Button>
                      </Link>
                    </Flex>
                  </Card>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* PAGINATION */}
      <Pagination
        currentPage={page}
        onPageChange={setPage}
        totalPages={totalPages}
      />
    </Flex>
  );
};

export default UsersPage;
