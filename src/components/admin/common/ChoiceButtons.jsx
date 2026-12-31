"use client";

import React from "react";
import { Button, Flex } from "@radix-ui/themes";

// Tap-to-select buttons, the chosen one filled. options: [{ key, title }]
// `compact`: small buttons that keep their own width (for filter bars).
export default function ChoiceButtons({ label, options, value, onChange, invalid = false, compact = false }) {
  return (
    <Flex role="group" aria-label={label} gap={compact ? "1" : "2"} wrap="wrap">
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Button
            key={o.key}
            type="button"
            size={compact ? "1" : "2"}
            aria-pressed={active}
            variant={active ? "solid" : "surface"}
            color={active ? undefined : invalid ? "red" : "gray"}
            onClick={() => onChange(o.key)}
            style={{ flex: compact ? "0 0 auto" : "1 1 auto", cursor: "pointer" }}
          >
            {o.title}
          </Button>
        );
      })}
    </Flex>
  );
}
