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
}: {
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
      role="img"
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
        return (
          <g key={f.id}>
            <title>
              {[
                f.name,
                f.type,
                f.props?.price && `price ${f.props.price}`,
                f.props?.rent !== undefined && `rent ${f.props.rent}`,
                f.props?.amount && `amount ${f.props.amount}`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </title>
            <polygon
              points={f.shape.map((p) => `${p.x},${p.y}`).join(" ")}
              fill={f.color || "#9ca3af"}
              fillOpacity={thumbnail ? 0.85 : 0.35}
              stroke={owner < 0 ? "currentColor" : SEAT_COLORS[owner % 8]}
              strokeWidth={owner < 0 ? unit * 0.15 : unit * 0.6}
            />
            {!thumbnail && <text
              x={c.x}
              y={c.y - unit}
              textAnchor="middle"
              fontSize={unit * 1.4}
              fill="currentColor"
            >
              {f.name}
              {houses[f.id] ? ` (${houses[f.id]}⌂)` : ""}
            </text>}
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
          <circle
            key={p.id}
            cx={c.x + ((i % 4) - 1.5) * unit * 1.6}
            cy={c.y + unit * (1 + Math.floor(i / 4) * 1.6)}
            r={unit * 0.7}
            fill={SEAT_COLORS[i % 8]}
          />
        );
      })}
    </svg>
  );
}
