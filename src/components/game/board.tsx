import type { MapDefinition, PlayerState, Point } from "@/lib/types";

export const SEAT_COLORS = [
  "#e11d48", "#2563eb", "#16a34a", "#f59e0b",
  "#9333ea", "#0891b2", "#db2777", "#f97316",
];

function center(shape: Point[]) {
  const sum = shape.reduce((a, p) => ({ x: a.x + p.x, y: a.y + p.y }), {
    x: 0,
    y: 0,
  });
  return { x: sum.x / shape.length, y: sum.y / shape.length };
}

/** Draws any map. Players are in turn order; their index picks the color. */
export function Board({
  definition,
  players = [],
  houses = {},
  thumbnail = false,
  names = [],
  selected,
  targets = [],
  forSale,
  auction,
  onSelect,
  onPick,
  tag,
}: {
  /** Names of the players, in turn order. */
  names?: string[];
  selected?: string;
  /** Fields to point out, such as where a target can be picked. */
  targets?: string[];
  forSale?: string;
  auction?: string;
  onSelect?: (field: string) => void;
  /** While a target is wanted, a click on one of `targets` chooses it. */
  onPick?: (field: string) => void;
  /** What choosing a target costs. */
  tag?: (field: string) => { text: string; free: boolean; quiet?: boolean };
  /** Small preview: shapes only. */
  thumbnail?: boolean;
  definition: MapDefinition;
  players?: PlayerState[];
  houses?: Record<string, number>;
}) {
  const fields = (definition.fields ?? []).filter((f) => f.shape?.length);
  if (!fields.length) {
    return <p className="text-sm text-muted-foreground">No fields yet.</p>;
  }

  const points = fields.flatMap((f) => f.shape);
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const width = Math.max(...xs) - minX || 1;
  const height = Math.max(...ys) - minY || 1;

  // Maps use their own coordinates, so size text and tokens from the fields.
  const sizes = fields
    .map((f) => {
      const x = f.shape.map((p) => p.x);
      const y = f.shape.map((p) => p.y);
      return Math.min(
        Math.max(...x) - Math.min(...x),
        Math.max(...y) - Math.min(...y),
      );
    })
    .sort((a, b) => a - b);
  const unit = (sizes[Math.floor(sizes.length / 2)] || 10) / 10;
  const pad = unit * 2;
  const centers = new Map(fields.map((f) => [f.id, center(f.shape)]));

  return (
    <svg
      viewBox={`${minX - pad} ${minY - pad} ${width + 2 * pad} ${height + 2 * pad}`}
      className="max-h-[75vh] w-full"
      role={onSelect || onPick ? "group" : "img"}
      aria-label="Game board"
    >
      <defs>
        <marker
          id="arrow"
          viewBox="0 0 10 10"
          refX="5"
          refY="5"
          markerWidth="5"
          markerHeight="5"
          orient="auto"
        >
          <path d="M0 0 10 5 0 10z" fill="currentColor" />
        </marker>
      </defs>

      {fields.map((f) => {
        const c = centers.get(f.id)!;
        const owner = players.findIndex((p) => p.lots?.includes(f.id));
        const outline = f.shape.map((p) => `${p.x},${p.y}`).join(" ");
        const size = unit * 10;
        const mark = targets.includes(f.id) ? "#06b6d4" : f.id === forSale ? "#22c55e" : f.id === auction ? "#f59e0b" : f.id === selected ? "currentColor" : undefined;
        const cost = tag && targets.includes(f.id) ? tag(f.id) : undefined;
        const facts =
          f.type === "property"
            ? owner >= 0
              ? (names[owner] ?? "Owned")
              : f.props?.price !== undefined && `${f.props.price}`
            : f.type === "tax" && f.props?.amount !== undefined && `pay ${f.props.amount}`;
        // long names get smaller letters so they stay inside their field
        const fit = (text: string, most: number) => Math.min(most, (size * 1.6) / Math.max(1, text.length));
        const title = f.name || f.type.replaceAll("_", " ");
        const choose = () => (onPick ? targets.includes(f.id) && onPick(f.id) : onSelect?.(f.id));
        const usable = !thumbnail && (onSelect || onPick) && (!onPick || targets.includes(f.id));
        return (
          <g
            key={f.id}
            role={usable ? "button" : undefined}
            aria-label={usable ? title : undefined}
            tabIndex={usable ? 0 : undefined}
            onClick={usable ? choose : undefined}
            onKeyDown={usable ? (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), choose()) : undefined}
            className={usable ? "cursor-pointer outline-none hover:brightness-110 focus-visible:brightness-125" : undefined}
            opacity={onPick && !targets.includes(f.id) ? 0.4 : 1}
          >
            <title>
              {[f.name, f.type, f.props?.price && `price ${f.props.price}`, f.props?.rent !== undefined && `rent ${f.props.rent}`, f.props?.amount && `amount ${f.props.amount}`]
                .filter(Boolean)
                .join(" · ")}
            </title>
            <polygon
              points={outline}
              fill={f.color || "#9ca3af"}
              fillOpacity={thumbnail ? 0.85 : 0.3}
              // Only owned fields get a border; the map editor's previews keep a thin one.
              stroke={owner >= 0 ? SEAT_COLORS[owner % 8] : thumbnail ? "currentColor" : "none"}
              strokeOpacity={owner >= 0 ? 1 : 0.4}
              strokeWidth={owner >= 0 ? unit * 0.9 : unit * 0.15}
              strokeLinejoin="round"
            />
            {mark && <polygon points={outline} fill="none" stroke={mark} strokeWidth={unit * 1.1} strokeDasharray={`${unit * 1.6} ${unit}`} />}
            {cost && (
              <g textAnchor="middle" pointerEvents="none">
                <rect x={c.x - unit * 5.5} y={c.y + unit * 3.2} width={unit * 11} height={unit * 3} rx={unit * 1.5} fill={cost.free ? "#15803d" : cost.quiet ? "#475569" : "#dc2626"} />
                <text x={c.x} y={c.y + unit * 5.3} fontSize={unit * 1.8} fontWeight="700" fill="#ffffff">
                  {cost.text}
                </text>
              </g>
            )}
            {!thumbnail && (
              <g fill="currentColor" textAnchor="middle">
                <text x={c.x} y={c.y - unit * 2} fontSize={fit(title, unit * 1.7)} fontWeight="700">
                  {title}
                </text>
                {facts && (
                  <text x={c.x} y={c.y - unit * 0.4} fontSize={fit(facts, unit * 1.4)} opacity="0.75">
                    {facts}
                  </text>
                )}
                {!!houses[f.id] && (
                  <text x={c.x} y={c.y + unit * 3.9} fontSize={unit * 1.4}>
                    {"⌂".repeat(Math.min(houses[f.id], 8))}
                  </text>
                )}
              </g>
            )}
          </g>
        );
      })}

      {(definition.connections ?? []).map((conn) => {
        const a = centers.get(conn.from);
        const b = centers.get(conn.to);
        if (!a || !b) return null;
        // Only the middle part, so names and tokens stay readable.
        const at = (t: number) =>
          `${a.x + (b.x - a.x) * t},${a.y + (b.y - a.y) * t}`;
        return (
          <polyline
            key={`${conn.from}>${conn.to}`}
            points={`${at(0.35)} ${at(0.55)} ${at(0.65)}`}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.35}
            strokeWidth={unit * 0.2}
            markerMid="url(#arrow)"
          />
        );
      })}

      {players.map((p, i) => {
        const c = centers.get(p.position);
        if (!c) return null;
        return (
          <g
            key={p.id}
            style={{ transform: `translate(${c.x + ((i % 4) - 1.5) * unit * 2}px, ${c.y + unit * (1.7 + Math.floor(i / 4) * 1.8)}px)`, transition: "transform 0.3s ease" }}
            pointerEvents="none"
          >
            <circle r={unit * 1} fill={SEAT_COLORS[i % 8]} stroke="#ffffff" strokeWidth={unit * 0.25} />
            <text y={unit * 0.42} textAnchor="middle" fontSize={unit * 1.2} fontWeight="700" fill="#ffffff">
              {(names[i] ?? "").slice(0, 1).toUpperCase()}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
