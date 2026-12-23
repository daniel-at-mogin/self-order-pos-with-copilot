"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useId, useState, useTransition, type ReactNode } from "react";
import { FormMessage } from "@/app/(auth)/form-field";
import type { CatalogActionState } from "./action-state";

type SortableListProps<T extends { id: string }> = {
  items: T[];
  itemLabel: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  onReorder: (ids: string[]) => Promise<CatalogActionState>;
};

function SortableRow({
  id,
  label,
  disabled,
  children,
}: {
  id: string;
  label: string;
  disabled: boolean;
  children: ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled });

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={`flex items-start gap-2 rounded-lg border bg-background p-3 ${
        isDragging ? "relative z-10 shadow-md" : ""
      }`}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Pindahkan ${label}`}
        className="mt-0.5 cursor-grab touch-none rounded px-1 text-muted-foreground hover:bg-muted disabled:cursor-not-allowed"
        disabled={disabled}
      >
        ⠿
      </button>
      <div className="min-w-0 flex-1">{children}</div>
    </li>
  );
}

export function SortableList<T extends { id: string }>({
  items,
  itemLabel,
  renderItem,
  onReorder,
}: SortableListProps<T>) {
  const dndId = useId();
  const [ordered, setOrdered] = useState(items);
  const [source, setSource] = useState(items);
  const [state, setState] = useState<CatalogActionState>({ status: "idle" });
  const [pending, startTransition] = useTransition();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  // Server data wins whenever the page refreshes.
  if (items !== source) {
    setSource(items);
    setOrdered(items);
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = ordered.findIndex((item) => item.id === active.id);
    const to = ordered.findIndex((item) => item.id === over.id);
    if (from < 0 || to < 0) return;

    const previous = ordered;
    const next = arrayMove(ordered, from, to);
    setOrdered(next);
    startTransition(async () => {
      const result = await onReorder(next.map((item) => item.id));
      if (result.status === "error") setOrdered(previous);
      setState(result);
    });
  }

  return (
    <div className="grid gap-2">
      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={ordered.map((item) => item.id)}
          strategy={verticalListSortingStrategy}
        >
          <ul className="grid gap-2" aria-busy={pending}>
            {ordered.map((item) => (
              <SortableRow
                key={item.id}
                id={item.id}
                label={itemLabel(item)}
                disabled={pending}
              >
                {renderItem(item)}
              </SortableRow>
            ))}
          </ul>
        </SortableContext>
      </DndContext>
      {state.status === "idle" ? null : (
        <FormMessage status={state.status} message={state.message} />
      )}
    </div>
  );
}
