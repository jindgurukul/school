// src/components/utils/Pagination.jsx

"use client";

import React from "react";
import { Button, IconButton, Text } from "@radix-ui/themes";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";

const Pagination = ({
  totalPages,
  currentPage,
  onPageChange,
  maxVisiblePages = 3,
  // spacing above the bar; pass "" when it sits inside a flex row
  className = "mt-3",
}) => {
  if (totalPages <= 1) return null;

  const createPageRange = () => {
    const pages = [];

    // Show everything when total pages are small
    if (totalPages <= 9) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }

      return pages;
    }

    // First 2 pages
    pages.push(1, 2);

    // Center 3 pages
    let centerStart = currentPage - 1;
    let centerEnd = currentPage + 1;

    // Keep center group away from first 2 pages
    if (centerStart <= 3) {
      centerStart = 3;
      centerEnd = 5;
    }

    // Keep center group away from last 2 pages
    if (centerEnd >= totalPages - 2) {
      centerEnd = totalPages - 4;
      centerStart = totalPages - 6;
    }

    // First dots
    if (centerStart > 3) {
      pages.push("left-dots");
    }

    // Center 3 buttons
    for (let i = centerStart; i <= centerEnd; i++) {
      if (i > 2 && i < totalPages - 1) {
        pages.push(i);
      }
    }

    // Last dots
    if (centerEnd < totalPages - 2) {
      pages.push("right-dots");
    }

    // Last 2 pages
    pages.push(totalPages - 1, totalPages);

    return pages;
  };

  const pages = createPageRange();

  return (
    <nav
      aria-label="Pagination"
      className={`flex justify-center ${className}`}
    >
      <div
        className="flex items-center gap-1"
        style={{ maxWidth: "100%", overflowX: "auto", whiteSpace: "nowrap" }}
      >
        <IconButton
          size="1"
          variant="soft"
          color="gray"
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label="Previous page"
          title="Previous page"
        >
          <LuChevronLeft size={14} />
        </IconButton>

        {pages.map((page, index) =>
          page === "left-dots" || page === "right-dots" ? (
            <Text key={page} size="1" color="gray" className="px-1">
              …
            </Text>
          ) : (
            <Button
              key={`${page}-${index}`}
              size="1"
              variant={currentPage === page ? "solid" : "soft"}
              color={currentPage === page ? undefined : "gray"}
              onClick={() => onPageChange(page)}
              aria-current={currentPage === page ? "page" : undefined}
              style={{ minWidth: 24, fontVariantNumeric: "tabular-nums" }}
            >
              {page}
            </Button>
          ),
        )}

        <IconButton
          size="1"
          variant="soft"
          color="gray"
          disabled={currentPage === totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label="Next page"
          title="Next page"
        >
          <LuChevronRight size={14} />
        </IconButton>
      </div>
    </nav>
  );
};

export default Pagination;