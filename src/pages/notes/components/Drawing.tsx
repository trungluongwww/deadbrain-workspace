import { useLanguage } from "@/i18n";
import { useRef, useState, type PointerEvent } from "react";
import {
  Pencil,
  Square,
  Circle,
  MoveUpRight,
  Minus,
  Eraser,
  Undo2,
  Redo2,
} from "lucide-react";
import { canvasWidth, type Tool, type Point, type Stroke } from "@/utils/notes";
import styles from "../index.module.css";

const tools = [
  { kind: "brush", title: "Cọ tự do", icon: Pencil },
  { kind: "rectangle", title: "Khung chữ nhật", icon: Square },
  { kind: "ellipse", title: "Hình tròn / elip", icon: Circle },
  { kind: "arrow", title: "Mũi tên", icon: MoveUpRight },
  { kind: "line", title: "Đường thẳng", icon: Minus },
  { kind: "eraser", title: "Tẩy từng nét", icon: Eraser },
] as const;
const colors = ["#e03131", "#225ac7", "#278560", "#202923", "#e68813"];

// Keep stored ink values stable across themes.
function ink(color: string) {
  return color === "#202923" ? "var(--text)" : color;
}
export function useDrawing(strokes: Stroke[], save: (next: Stroke[]) => void) {
  const [tool, setTool] = useState<Tool>("brush");
  const [color, setColor] = useState(colors[0]);
  const [width, setWidth] = useState(3);
  const [past, setPast] = useState<Stroke[][]>([]);
  const [future, setFuture] = useState<Stroke[][]>([]);
  function commit(next: Stroke[]) {
    setPast([...past.slice(-49), strokes]);
    setFuture([]);
    save(next);
  }
  function undo() {
    if (!past.length) return;
    setFuture([...future, strokes]);
    save(past.at(-1)!);
    setPast(past.slice(0, -1));
  }
  function redo() {
    if (!future.length) return;
    setPast([...past, strokes]);
    save(future.at(-1)!);
    setFuture(future.slice(0, -1));
  }
  return {
    strokes,
    tool,
    setTool,
    color,
    setColor,
    width,
    setWidth,
    commit,
    undo,
    redo,
    canUndo: !!past.length,
    canRedo: !!future.length,
  };
}
type Drawing = ReturnType<typeof useDrawing>;

export function DrawTools({ drawing: d }: { drawing: Drawing }) {
  const { t, translate } = useLanguage();
  return (
    <div className={styles.tools}>
      <button
        title={t("Hoàn tác nét vẽ")}
        disabled={!d.canUndo}
        onClick={d.undo}
      >
        <Undo2 />
      </button>
      <button
        title={t("Làm lại nét vẽ")}
        disabled={!d.canRedo}
        onClick={d.redo}
      >
        <Redo2 />
      </button>
      {tools.map(({ kind, title, icon: Icon }) => (
        <button
          key={kind}
          title={translate(title)}
          aria-pressed={d.tool === kind}
          onClick={() => d.setTool(kind)}
        >
          <Icon />
        </button>
      ))}
      <div className={styles.palette}>
        {colors.map((color) => (
          <button
            key={color}
            title={t("Màu") + " " + color}
            aria-pressed={d.color === color}
            onClick={() => d.setColor(color)}
          >
            <i style={{ background: ink(color) }} />
          </button>
        ))}
      </div>
      <select
        aria-label={t("Độ dày nét")}
        value={d.width}
        onChange={(e) => d.setWidth(Number(e.target.value))}
      >
        {[1, 2, 3, 5, 8, 12].map((n) => (
          <option value={n} key={n}>
            {n} px
          </option>
        ))}
      </select>
    </div>
  );
}
function Shape({ stroke }: { stroke: Stroke }) {
  const { kind, points } = stroke;
  const color = ink(stroke.color);
  const [x, y] = points[0];
  const [endX, endY] = points.at(-1)!;
  const dx = endX - x,
    dy = endY - y;
  if (points.length === 1)
    return (
      <circle cx={x} cy={y} r={stroke.width / 2} fill={color} stroke="none" />
    );
  if (kind === "brush") return <polyline points={points.join(" ")} />;
  if (kind === "rectangle")
    return (
      <rect
        x={Math.min(x, endX)}
        y={Math.min(y, endY)}
        width={Math.abs(dx)}
        height={Math.abs(dy)}
      />
    );
  if (kind === "ellipse")
    return (
      <ellipse
        cx={x + dx / 2}
        cy={y + dy / 2}
        rx={Math.abs(dx / 2)}
        ry={Math.abs(dy / 2)}
      />
    );
  const length = Math.hypot(dx, dy);
  const head = Math.min(length / 2, 10 + stroke.width * 2);
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${(Math.atan2(dy, dx) * 180) / Math.PI})`}
    >
      <line x2={kind === "arrow" ? length - head / 2 : length} />
      {kind === "arrow" && (
        <path
          d={`M${length} 0 l-${head} ${head * 0.38} v-${head * 0.76} Z`}
          fill={color}
          stroke="none"
        />
      )}
    </g>
  );
}
function position(e: PointerEvent<SVGSVGElement>): Point {
  const rect = e.currentTarget.getBoundingClientRect();
  const scale = canvasWidth / rect.width;
  return [
    Math.max(
      0,
      Math.min(canvasWidth, Math.round((e.clientX - rect.left) * scale)),
    ),
    Math.max(
      0,
      Math.min(
        Math.floor(rect.height * scale),
        Math.round((e.clientY - rect.top) * scale),
      ),
    ),
  ];
}
function extend(stroke: Stroke, point: Point, shift: boolean): Stroke {
  const [first] = stroke.points;
  if (stroke.kind === "brush") {
    const last = stroke.points.at(-1)!;
    if (last[0] === point[0] && last[1] === point[1]) return stroke;
    return { ...stroke, points: [...stroke.points, point] };
  }
  if (shift && (stroke.kind === "ellipse" || stroke.kind === "rectangle")) {
    const dx = point[0] - first[0],
      dy = point[1] - first[1];
    const size = Math.min(Math.abs(dx), Math.abs(dy));
    point = [first[0] + Math.sign(dx) * size, first[1] + Math.sign(dy) * size];
  }
  return { ...stroke, points: [first, point] };
}
export function Ink({
  drawing: d,
  enabled,
}: {
  drawing: Drawing;
  enabled: boolean;
}) {
  const { t } = useLanguage();
  const [draft, setDraft] = useState<Stroke>();
  const pointer = useRef<number | null>(null);
  function start(e: PointerEvent<SVGSVGElement>) {
    if (!enabled || e.button !== 0 || pointer.current !== null) return;
    e.preventDefault();
    if (d.tool === "eraser") {
      const index = (e.target as Element)
        .closest("[data-index]")
        ?.getAttribute("data-index");
      if (index != null)
        d.commit(d.strokes.filter((_, i) => i !== Number(index)));
      return;
    }
    pointer.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraft({
      kind: d.tool,
      width: d.width,
      color: d.color,
      points: [position(e)],
    });
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    if (pointer.current !== e.pointerId) return;
    const point = position(e);
    setDraft((prev) => prev && extend(prev, point, e.shiftKey));
  }
  function finish(e: PointerEvent<SVGSVGElement>) {
    if (pointer.current !== e.pointerId) return;
    pointer.current = null;
    if (draft && e.type === "pointerup") {
      const stroke = extend(draft, position(e), e.shiftKey);
      if (
        stroke.kind === "brush" ||
        stroke.points[0].join() !== stroke.points.at(-1)!.join()
      )
        d.commit([...d.strokes, stroke]);
    }
    setDraft(undefined);
  }
  return (
    <svg
      aria-label={t("Lớp vẽ")}
      className={styles.ink}
      data-tool={enabled ? d.tool : undefined}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={finish}
      onPointerCancel={finish}
      onLostPointerCapture={finish}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {d.strokes.map((stroke, i) => (
        <g
          key={i}
          data-index={i}
          stroke={ink(stroke.color)}
          strokeWidth={stroke.width}
        >
          <Shape stroke={stroke} />
        </g>
      ))}
      {draft && (
        <g stroke={ink(draft.color)} strokeWidth={draft.width}>
          <Shape stroke={draft} />
        </g>
      )}
    </svg>
  );
}
