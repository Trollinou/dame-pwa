import { ref, computed, onBeforeUnmount, type Ref, type CSSProperties } from 'vue';

export interface UseBoardDragReorderOptions {
  /** Désactive le glisser-déposer (ex: lorsque l'étape est déjà validée). */
  disabled?: Ref<boolean>;
  /** Seuil en pixels avant d'activer le mode glissement. */
  dragThresholdPx?: number;
}

interface SlotRect {
  index: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  cx: number;
  cy: number;
}

/**
 * Composable de réordonnancement par glisser-déposer (Pointer Events)
 * avec prévisualisation flottante et réorganisation en direct pour les grilles de diagrammes.
 * @param items
 * @param options
 */
export function useBoardDragReorder<T>(
  items: Ref<T[]>,
  options: UseBoardDragReorderOptions = {}
) {
  const dragSourceIndex = ref<number | null>(null);
  const dragTargetIndex = ref<number | null>(null);
  const isDraggingCard = ref(false);
  const pointerX = ref(0);
  const pointerY = ref(0);
  const cardWidth = ref(0);
  const cardHeight = ref(0);

  const threshold = options.dragThresholdPx ?? 6;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragOffsetX = 0;
  let dragOffsetY = 0;
  let slotRects: SlotRect[] = [];

  const displayItems = computed<T[]>(() => {
    if (!isDraggingCard.value || dragSourceIndex.value === null || dragTargetIndex.value === null) {
      return items.value;
    }
    if (dragSourceIndex.value === dragTargetIndex.value) {
      return items.value;
    }
    const list = [...items.value];
    const [moved] = list.splice(dragSourceIndex.value, 1);
    if (moved === undefined) {
      return items.value;
    }
    list.splice(dragTargetIndex.value, 0, moved);
    return list;
  });

  const draggedItem = computed<T | null>(() => {
    if (!isDraggingCard.value || dragSourceIndex.value === null) {
      return null;
    }
    return items.value[dragSourceIndex.value] ?? null;
  });

  const floatingStyle = computed<CSSProperties | undefined>(() => {
    if (!isDraggingCard.value) {
      return undefined;
    }
    return {
      left: `${pointerX.value - dragOffsetX}px`,
      top: `${pointerY.value - dragOffsetY}px`,
      width: `${cardWidth.value}px`,
      height: `${cardHeight.value}px`,
    };
  });

  const reorderItems = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) {
      return;
    }
    const list = [...items.value];
    const [moved] = list.splice(fromIndex, 1);
    if (moved === undefined) {
      return;
    }
    list.splice(toIndex, 0, moved);
    items.value = list;
  };

  const captureSlotRects = (cardEl: HTMLElement | null) => {
    slotRects = [];
    const gridEl = cardEl?.parentElement;
    if (!gridEl) {
      return;
    }
    const nodes = Array.from(gridEl.querySelectorAll<HTMLElement>('[data-order-index]'));
    slotRects = nodes
      .map((node) => {
        const idx = Number(node.dataset.orderIndex);
        const rect = node.getBoundingClientRect();
        return {
          index: idx,
          left: rect.left,
          right: rect.right,
          top: rect.top,
          bottom: rect.bottom,
          cx: rect.left + rect.width / 2,
          cy: rect.top + rect.height / 2,
        };
      })
      .filter((slot) => !Number.isNaN(slot.index))
      .sort((a, b) => a.index - b.index);
  };

  const findTargetSlotIndex = (x: number, y: number): number | null => {
    const hasMeasuredSlots = slotRects.some((slot) => slot.right > slot.left || slot.bottom > slot.top);
    if (!hasMeasuredSlots) {
      const el = document.elementFromPoint?.(x, y);
      const card = el?.closest('[data-order-index]') as HTMLElement | null;
      if (card) {
        const idx = Number(card.dataset.orderIndex);
        if (!Number.isNaN(idx)) {
          return idx;
        }
      }
      return null;
    }

    for (const slot of slotRects) {
      if (x >= slot.left && x <= slot.right && y >= slot.top && y <= slot.bottom) {
        return slot.index;
      }
    }
    let closestIndex = slotRects[0].index;
    let minDistanceSq = Infinity;
    for (const slot of slotRects) {
      const dx = x - slot.cx;
      const dy = y - slot.cy;
      const distSq = dx * dx + dy * dy;
      if (distSq < minDistanceSq) {
        minDistanceSq = distSq;
        closestIndex = slot.index;
      }
    }
    return closestIndex;
  };

  const cleanupDragListeners = () => {
    window.removeEventListener('pointermove', onWindowPointerMove);
    window.removeEventListener('pointerup', onWindowPointerUp);
    window.removeEventListener('pointercancel', onWindowPointerCancel);
  };

  const resetDragState = () => {
    cleanupDragListeners();
    dragSourceIndex.value = null;
    dragTargetIndex.value = null;
    isDraggingCard.value = false;
    slotRects = [];
  };

  const onWindowPointerMove = (e: PointerEvent) => {
    if (dragSourceIndex.value === null) {
      return;
    }

    pointerX.value = e.clientX;
    pointerY.value = e.clientY;

    if (!isDraggingCard.value) {
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      if (Math.hypot(dx, dy) < threshold) {
        return;
      }
      isDraggingCard.value = true;
    }

    const nextTarget = findTargetSlotIndex(e.clientX, e.clientY);
    if (nextTarget !== null) {
      dragTargetIndex.value = nextTarget;
    }
  };

  const onWindowPointerUp = () => {
    if (
      isDraggingCard.value &&
      dragSourceIndex.value !== null &&
      dragTargetIndex.value !== null &&
      dragSourceIndex.value !== dragTargetIndex.value
    ) {
      reorderItems(dragSourceIndex.value, dragTargetIndex.value);
    }
    resetDragState();
  };

  const onWindowPointerCancel = () => {
    resetDragState();
  };

  const onCardPointerDown = (e: PointerEvent, index: number) => {
    if (options.disabled?.value) {
      return;
    }
    if (e.button !== 0 && e.pointerType === 'mouse') {
      return;
    }
    resetDragState();

    const targetEl = e.target as HTMLElement | null;
    const cardEl = (e.currentTarget as HTMLElement | null) ?? targetEl?.closest<HTMLElement>('[data-order-index]') ?? null;
    if (cardEl) {
      const rect = cardEl.getBoundingClientRect();
      cardWidth.value = rect.width;
      cardHeight.value = rect.height;
      dragOffsetX = e.clientX - rect.left;
      dragOffsetY = e.clientY - rect.top;
      captureSlotRects(cardEl);
    }

    dragSourceIndex.value = index;
    dragTargetIndex.value = index;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    pointerX.value = e.clientX;
    pointerY.value = e.clientY;

    window.addEventListener('pointermove', onWindowPointerMove);
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerCancel);
  };

  onBeforeUnmount(() => {
    cleanupDragListeners();
  });

  return {
    dragSourceIndex,
    dragTargetIndex,
    isDraggingCard,
    displayItems,
    draggedItem,
    floatingStyle,
    onCardPointerDown,
    resetDragState,
    cleanupDragListeners,
  };
}
