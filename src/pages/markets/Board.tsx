import { useEffect, useRef } from "react";
import { GripVertical } from "lucide-react";
import { useLanguage } from "@/i18n";
import type { Watchlist } from "@/utils/markets";
import Quotes from "./Quotes";
import s from "./index.module.css";

function startDrag(board: HTMLDivElement, from: number, x: number, y: number) {
  const cards = Array.from(board.children) as HTMLElement[];
  const source = cards[from];
  const rect = source.getBoundingClientRect();
  const grabX = x - rect.left,
    grabY = y - rect.top;
  const animate = !window.matchMedia("(prefers-reduced-motion: reduce)")
    .matches;
  let to = from,
    frame = 0;
  const order = cards.slice();
  const transitions: Animation[] = [];
  const positions = () =>
    order.map((card) => ({
      left: card.offsetLeft,
      top: card.offsetTop,
      width: card.offsetWidth,
      height: card.offsetHeight,
    }));
  let slots = positions();
  source.dataset.drag = "source";

  // CSS order previews the move without remounting tables or changing pointer capture.
  function preview(index: number) {
    const before = animate
      ? cards.map((card) => card.getBoundingClientRect())
      : [];
    order.splice(index, 0, order.splice(to, 1)[0]);
    to = index;
    for (const transition of transitions) transition.cancel();
    transitions.length = 0;
    order.forEach((card, i) => {
      card.style.order = String(i);
    });
    slots = positions();
    if (!animate) return;
    const after = cards.map((card) => card.getBoundingClientRect());
    cards.forEach((card, i) => {
      if (card === source) return;
      const dx = before[i].left - after[i].left,
        dy = before[i].top - after[i].top;
      if (
        (dx || dy) &&
        Math.max(before[i].bottom, after[i].bottom) > 0 &&
        Math.min(before[i].top, after[i].top) < innerHeight
      )
        transitions.push(
          card.animate(
            [
              { transform: `translate(${dx}px,${dy}px)` },
              { transform: "none" },
            ],
            { duration: 180, easing: "ease-out" },
          ),
        );
    });
  }
  function track() {
    frame = 0;
    const step =
      y < 56
        ? -16
        : y > innerHeight - 56 &&
            board.getBoundingClientRect().bottom > innerHeight
          ? 16
          : 0;
    if (step) {
      const previous = scrollY;
      window.scrollBy(0, step);
      if (scrollY !== previous) frame = requestAnimationFrame(track);
    }
    const box = board.getBoundingClientRect();
    const px = x - box.left,
      py = y - box.top;
    const index = slots.findIndex(
      (r) =>
        px >= r.left &&
        px < r.left + r.width &&
        py >= r.top &&
        py < r.top + r.height,
    );
    if (index >= 0 && index !== to) preview(index);
    const slot = slots[to];
    source.style.transform = `translate(${px - grabX - slot.left}px,${py - grabY - slot.top}px)`;
  }
  function clear() {
    for (const card of cards) card.style.order = "";
  }
  return {
    update(left: number, top: number) {
      x = left;
      y = top;
      if (!frame) frame = requestAnimationFrame(track);
    },
    stop(commit?: (to: number) => Promise<void>) {
      if (frame && commit) {
        cancelAnimationFrame(frame);
        track();
      }
      cancelAnimationFrame(frame);
      const box = board.getBoundingClientRect();
      const drop =
        commit &&
        x >= box.left &&
        x <= box.right &&
        y >= box.top &&
        y <= box.bottom;
      if (!drop) for (const transition of transitions) transition.cancel();
      delete source.dataset.drag;
      source.style.transform = "";
      if (drop && to !== from) void commit(to).finally(clear);
      else clear();
    },
  };
}

export default function Board({
  lists,
  busy,
  open,
  add,
  reorder,
}: {
  lists: Watchlist[];
  busy: boolean;
  open: (id: string) => void;
  add: (id: string) => void;
  reorder: (lists: Watchlist[]) => Promise<void>;
}) {
  const { t } = useLanguage();
  const board = useRef<HTMLDivElement>(null);
  const drag = useRef<ReturnType<typeof startDrag> | null>(null);
  function reset() {
    drag.current?.stop();
    drag.current = null;
  }
  useEffect(() => reset, []);
  async function move(from: number, to: number) {
    if (busy || from === to || !lists[to]) return;
    const next = lists.slice();
    next.splice(to, 0, next.splice(from, 1)[0]);
    await reorder(next);
  }
  return (
    <div ref={board} className={s.board}>
      {lists.map((list, index) => (
        <Quotes
          key={list.id}
          list={list}
          busy={busy}
          open={() => open(list.id)}
          add={() => add(list.id)}
          handle={
            lists.length > 1 && (
              <button
                className={s.grip}
                aria-label={t("Sắp xếp") + " · " + list.name}
                aria-disabled={busy}
                title={t("Kéo thả hoặc dùng phím ↑ ↓")}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    reset();
                    return;
                  }
                  if (
                    ![
                      "ArrowLeft",
                      "ArrowRight",
                      "ArrowUp",
                      "ArrowDown",
                    ].includes(e.key)
                  )
                    return;
                  e.preventDefault();
                  if (!drag.current)
                    move(
                      index,
                      index +
                        (e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1),
                    );
                }}
                onPointerDown={(e) => {
                  if (busy || drag.current || !e.isPrimary || e.button !== 0)
                    return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  drag.current = startDrag(
                    board.current!,
                    index,
                    e.clientX,
                    e.clientY,
                  );
                }}
                onPointerMove={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId))
                    drag.current?.update(e.clientX, e.clientY);
                }}
                onPointerUp={(e) => {
                  if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                  drag.current?.stop((to) => move(index, to));
                  drag.current = null;
                }}
                onPointerCancel={reset}
                onLostPointerCapture={reset}
              >
                <GripVertical size={17} />
              </button>
            )
          }
        />
      ))}
    </div>
  );
}
