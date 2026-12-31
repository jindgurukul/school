"use client";

import React from "react";
import { Badge, Flex, Tooltip } from "@radix-ui/themes";
import { FaGlobe, FaMobileAlt } from "react-icons/fa";
import { flag } from "@/lib/services/galleryServices";

const PLATFORMS = [
  { field: "show_on_website", label: "Website", Icon: FaGlobe, where: "on the website" },
  { field: "show_on_app", label: "App", Icon: FaMobileAlt, where: "in the mobile app" },
];

/**
 * 🌐 Website / 📱 App badges. Filled = visible, muted + struck = hidden.
 * onToggle(field) is called on click; omit it for read-only badges.
 */
export default function VisibilityBadges({ album, onToggle, disabled, size = "1" }) {
  return (
    <Flex gap="1" align="center">
      {PLATFORMS.map(({ field, label, Icon, where }) => {
        const on = flag(album[field]);
        const tip = `${on ? "Listed" : "Hidden"} ${where}${onToggle ? ` · click to ${on ? "hide" : "show"}` : ""}`;
        return (
          <Tooltip key={field} content={tip}>
            <Badge
              asChild={Boolean(onToggle)}
              size={size}
              color={on ? "blue" : "gray"}
              variant={on ? "solid" : "outline"}
              style={{
                opacity: on ? 1 : 0.6,
                textDecoration: on ? "none" : "line-through",
                cursor: onToggle && !disabled ? "pointer" : "default",
              }}
            >
              {onToggle ? (
                <button
                  type="button"
                  disabled={disabled}
                  aria-pressed={on}
                  aria-label={tip}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggle(field);
                  }}
                  style={{ border: "none" }}
                >
                  <Icon size={10} /> {label}
                </button>
              ) : (
                <span>
                  <Icon size={10} /> {label}
                </span>
              )}
            </Badge>
          </Tooltip>
        );
      })}
    </Flex>
  );
}
