"use client";

import React from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Badge, Checkbox, DropdownMenu, Flex, IconButton, Text, Tooltip } from "@radix-ui/themes";
import {
  FaEdit,
  FaEllipsisV,
  FaEye,
  FaEyeSlash,
  FaRedo,
  FaStar,
  FaTrash,
} from "react-icons/fa";
import { DragHandle } from "@/components/admin/common/SortableList";

const Tile = ({ image, isCover, selected, dragDisabled, onToggleSelect, onAction }) => {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: String(image.id), disabled: dragDisabled });

  const failed = image.processing_status === "failed";
  const pending = image.processing_status === "pending";
  const hidden = image.status === "inactive";

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 10 : "auto",
        opacity: isDragging ? 0.85 : 1,
        position: "relative",
        borderRadius: 10,
        overflow: "hidden",
        background: image.dominant_color || "var(--gray-3)",
        boxShadow: isDragging
          ? "0 8px 24px rgba(0,0,0,0.25)"
          : selected
            ? "0 0 0 3px var(--accent-9)"
            : "0 1px 3px rgba(0,0,0,0.12)",
        aspectRatio: "1 / 1",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image.thumbnail_url}
        alt={image.alt_text || image.title || ""}
        loading="lazy"
        decoding="async"
        onClick={() => onAction("edit", image)}
        onError={(e) => {
          e.currentTarget.style.visibility = "hidden";
        }}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          display: "block",
          cursor: "pointer",
          opacity: hidden ? 0.45 : 1,
        }}
      />

      {/* top bar */}
      <Flex
        justify="between"
        align="center"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          padding: 6,
          background: "linear-gradient(rgba(0,0,0,0.45), transparent)",
        }}
      >
        <Checkbox
          checked={selected}
          onCheckedChange={() => onToggleSelect(image.id)}
          aria-label="Select photo"
          style={{ background: "#fff" }}
        />
        <Flex gap="1" align="center">
          <span style={{ color: "#fff", display: "flex" }}>
            <DragHandle
              handleProps={{ ref: setActivatorNodeRef, ...attributes, ...listeners }}
              disabled={dragDisabled}
            />
          </span>
          <DropdownMenu.Root>
            <DropdownMenu.Trigger>
              <IconButton size="1" variant="solid" color="gray" highContrast aria-label="Photo actions">
                <FaEllipsisV />
              </IconButton>
            </DropdownMenu.Trigger>
            <DropdownMenu.Content align="end">
              <DropdownMenu.Item onSelect={() => onAction("edit", image)}>
                <FaEdit /> Edit details
              </DropdownMenu.Item>
              {!isCover && (
                <DropdownMenu.Item onSelect={() => onAction("cover", image)}>
                  <FaStar /> Set as cover
                </DropdownMenu.Item>
              )}
              <DropdownMenu.Item onSelect={() => onAction(hidden ? "show" : "hide", image)}>
                {hidden ? <FaEye /> : <FaEyeSlash />} {hidden ? "Show" : "Hide"}
              </DropdownMenu.Item>
              <DropdownMenu.Item onSelect={() => onAction("regenerate", image)}>
                <FaRedo /> Regenerate
              </DropdownMenu.Item>
              <DropdownMenu.Separator />
              <DropdownMenu.Item color="red" onSelect={() => onAction("delete", image)}>
                <FaTrash /> Delete
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        </Flex>
      </Flex>

      {/* bottom badges */}
      <Flex
        gap="1"
        wrap="wrap"
        align="center"
        style={{ position: "absolute", left: 6, right: 6, bottom: 6 }}
      >
        {isCover && (
          <Badge color="amber" variant="solid">
            <FaStar size={9} /> Cover
          </Badge>
        )}
        {hidden && (
          <Badge color="gray" variant="solid">
            Hidden
          </Badge>
        )}
        {pending && (
          <Badge color="blue" variant="solid">
            Processing
          </Badge>
        )}
        {failed && (
          <Tooltip content={image.processing_error || "Processing failed"}>
            <Badge color="red" variant="solid" style={{ cursor: "pointer" }} onClick={() => onAction("regenerate", image)}>
              Failed · <FaRedo size={9} /> Regenerate
            </Badge>
          </Tooltip>
        )}
      </Flex>
      {failed && image.processing_error && (
        <Text
          as="div"
          size="1"
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: "40%",
            padding: "0 8px",
            color: "#fff",
            textShadow: "0 1px 2px #000",
            textAlign: "center",
          }}
        >
          {image.processing_error}
        </Text>
      )}
    </div>
  );
};

/**
 * Drag-and-drop photo grid. Calls onReorder(newImages) once per drop.
 */
export default function SortablePhotoGrid({
  images,
  coverId,
  selected,
  onToggleSelect,
  onReorder,
  onAction,
  dragDisabled = false,
  minTile = 150,
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const ids = images.map((img) => String(img.id));

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    onReorder(arrayMove(images, from, to));
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={ids} strategy={rectSortingStrategy}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(auto-fill, minmax(${minTile}px, 1fr))`,
            gap: 10,
          }}
        >
          {images.map((image) => (
            <Tile
              key={image.id}
              image={image}
              isCover={Number(coverId) === Number(image.id)}
              selected={selected.has(image.id)}
              dragDisabled={dragDisabled}
              onToggleSelect={onToggleSelect}
              onAction={onAction}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
