"use client";

import React from "react";
import { Select } from "@radix-ui/themes";
import { WEBSITES } from "@/lib/constants";

// Website picker. `allowAll` adds "All websites" (for filters).
export default function WebsiteSelect({ value, onChange, allowAll = false, size = "2", invalid = false, style }) {
  return (
    <Select.Root size={size} value={value || undefined} onValueChange={onChange}>
      <Select.Trigger
        placeholder="Select a website"
        aria-label="Website"
        aria-invalid={invalid}
        color={invalid ? "red" : undefined}
        style={{ width: "100%", ...style }}
      />
      <Select.Content position="popper">
        {allowAll && <Select.Item value="all">All websites</Select.Item>}
        {WEBSITES.map((w) => (
          <Select.Item key={w.key} value={w.key}>{w.title}</Select.Item>
        ))}
      </Select.Content>
    </Select.Root>
  );
}
