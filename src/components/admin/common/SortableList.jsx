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
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { restrictToVerticalAxis } from "./modifiers";
import { CSS } from "@dnd-kit/utilities";
import { RxDragHandleDots2 } from "react-icons/rx";

/* ================= DRAG HANDLE ================= */

export const DragHandle = ({ handleProps, disabled }) => (
  <button
    type="button"
    aria-label="Drag to reorder"
    disabled={disabled}
    {...handleProps}
    style={{
      cursor: disabled ? "not-allowed" : "grab",
      touchAction: "none",
      background: "transparent",
      border: "none",
      padding: 4,
      color: "var(--gray-9)",
      display: "flex",
      alignItems: "center",
      opacity: disabled ? 0.4 : 1,
    }}
  >
    <RxDragHandleDots2 size={20} />
  </button>
);

/* ================= ROW ================= */

const SortableRow = ({ id, disabled, children }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    position: "relative",
    zIndex: isDragging ? 10 : "auto",
    opacity: isDragging ? 0.85 : 1,
    boxShadow: isDragging ? "0 8px 24px rgba(0,0,0,0.15)" : undefined,
    borderRadius: 8,
  };

  const handleProps = {
    ref: setActivatorNodeRef,
    ...attributes,
    ...listeners,
  };

  return (
    <div ref={setNodeRef} style={style}>
      {children({ handleProps, isDragging })}
    </div>
  );
};

/* ================= LIST ================= */

/**
 * Vertical drag-and-drop list.
 * Calls onReorder(newItems, movedItem) once per drop.
 */
export default function SortableList({
  items,
  getId = (item) => item.id,
  onReorder,
  renderItem,
  disabled = false,
  gap = 8,
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const ids = items.map((item) => String(getId(item)));

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    onReorder(arrayMove(items, from, to), items[from]);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis]}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <div style={{ display: "flex", flexDirection: "column", gap }}>
          {items.map((item, index) => (
            <SortableRow
              key={ids[index]}
              id={ids[index]}
              disabled={disabled}
            >
              {(dragState) => renderItem(item, index, dragState)}
            </SortableRow>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
