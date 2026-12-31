"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Box, Flex, Spinner, Text } from "@radix-ui/themes";
import { useAuth } from "@/context/AuthContext";
import { homePath } from "@/lib/homePath";
import AuthForm from "./AuthForm";

export default function LoginPageLayout() {
  const { user, initializing } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!initializing && user) router.replace(homePath(user));
  }, [initializing, user, router]);

  return (
    <Flex align="center" justify="center" p="4" className="login-page">
      <Image
        src="/images/photos/campus-building.webp"
        alt=""
        fill
        priority
        sizes="100vw"
        className="login-bg"
      />
      <div className="login-box">
        <Flex direction="column" align="center" gap="2" mb="5">
          <Image
            src="/images/logo/gurukul-logo.webp"
            alt=""
            width={64}
            height={64}
          />
          <Box style={{ textAlign: "center" }}>
            <Text as="div" size="4" weight="bold">
              Gurukul Vidyapeeth, Jind
            </Text>
            <Text as="div" size="2" weight="medium">
              Login or create an account
            </Text>
          </Box>
        </Flex>

        {initializing || user ? (
          <Flex justify="center" py="5">
            <Spinner size="3" />
          </Flex>
        ) : (
          <AuthForm />
        )}

        <Box mt="4" style={{ textAlign: "center" }}>
          <Link
            href="/"
            style={{ fontSize: 13, fontWeight: 500, color: "var(--gray-12)" }}
          >
            Back to website
          </Link>
        </Box>
      </div>
    </Flex>
  );
}
