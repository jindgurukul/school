"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card, Flex, Spinner, Text } from "@radix-ui/themes";
import { useAuth } from "@/context/AuthContext";
import { isAdminUser } from "@/lib/homePath";

// Welcome page for normal users. Admins are sent to the admin panel.
export default function UserDashboard() {
  const { user, initializing, logout } = useAuth();
  const router = useRouter();
  const redirectTo = !user ? "/login" : isAdminUser(user) ? "/admin" : "";

  useEffect(() => {
    if (!initializing && redirectTo) router.replace(redirectTo);
  }, [initializing, redirectTo, router]);

  return (
    <Flex align="center" justify="center" p="4" style={{ minHeight: "100vh", background: "var(--gray-2)" }}>
      {initializing || redirectTo ? (
        <Spinner size="3" />
      ) : (
        <Card size="4" style={{ width: "100%", maxWidth: 480 }}>
          <Flex direction="column" align="center" gap="3" style={{ textAlign: "center" }}>
            <Image src="/images/logo/gurukul-logo.webp" alt="" width={72} height={72} />
            <Text as="div" size="6" weight="bold" style={{ overflowWrap: "anywhere" }}>
              Welcome{user.name ? `, ${user.name}` : ""}
            </Text>
            <Text as="div" size="2" color="gray">Gurukul Vidyapeeth, Jind</Text>
            <Flex gap="3" mt="3">
              <Button asChild variant="soft"><Link href="/">Go to website</Link></Button>
              <Button variant="soft" color="red" onClick={logout}>Logout</Button>
            </Flex>
          </Flex>
        </Card>
      )}
    </Flex>
  );
}
