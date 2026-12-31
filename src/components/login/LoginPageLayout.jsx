"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Box, Button, Flex, Spinner, Text } from "@radix-ui/themes";
import { useAuth } from "@/context/AuthContext";
import AuthForm from "./AuthForm";

export default function LoginPageLayout() {
  const { user, isAuthenticated, initializing, logout } = useAuth();
  const router = useRouter();
  const isAdmin = user?.role === "admin" || user?.role === "superadmin";

  useEffect(() => {
    if (!initializing && isAdmin) router.replace("/admin");
  }, [initializing, isAdmin, router]);

  return (
    <Flex align="center" justify="center" p="4" className="login-page">
      <Image src="/images/photos/campus-building.webp" alt="" fill priority sizes="100vw" className="login-bg" />
      <div className="login-box">
        <Flex direction="column" align="center" gap="2" mb="5">
          <Image src="/images/logo/gurukul-logo.webp" alt="" width={64} height={64} />
          <Box style={{ textAlign: "center" }}>
            <Text as="div" size="4" weight="bold">Gurukul Vidyapeeth, Jind</Text>
            <Text as="div" size="2" weight="medium">Admin Panel</Text>
          </Box>
        </Flex>

        {initializing || isAdmin ? (
          <Flex justify="center" py="5"><Spinner size="3" /></Flex>
        ) : isAuthenticated ? (
          <Flex direction="column" gap="3">
            <Text size="2">
              You are logged in as <strong>{user.email}</strong>, but this account has no admin access.
              Ask a super admin to give you access.
            </Text>
            <Button color="red" variant="soft" onClick={logout}>Logout</Button>
          </Flex>
        ) : (
          <AuthForm />
        )}

        <Box mt="4" style={{ textAlign: "center" }}>
          <Link href="/" style={{ fontSize: 13, fontWeight: 500, color: "var(--gray-12)" }}>Back to website</Link>
        </Box>
      </div>
    </Flex>
  );
}
