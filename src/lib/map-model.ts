// Pure helpers for editing a map definition. Each returns a new definition.
import type { Connection, Field, MapDefinition, Point } from "./types";

export type Draft = MapDefinition & {
  fields: Field[];
  connections: Connection[];
};

// Limits of the backend.
export const MAX_FIELDS = 1000;
export const MAX_CONNECTIONS = 4000;
export const MIN_POINTS = 3;
export const MAX_POINTS = 200;

export const FIELD_TYPES: Record<string, { label: string; color: string }> = {
  plain: { label: "Plain", color: "#9ca3af" },
  property: { label: "Property", color: "#2563eb" },
  tax: { label: "Tax", color: "#d97706" },
  prison: { label: "Prison", color: "#4b5563" },
  go_to_prison: { label: "Go to prison", color: "#e11d48" },
};

export const typeLabel = (type: string) => FIELD_TYPES[type]?.label ?? type;

export function toDraft(d: MapDefinition): Draft {
  return {
    ...d,
    fields: (d.fields ?? []).map((f) => ({ ...f, shape: f.shape ?? [] })),
    connections: d.connections ?? [],
  };
}

const round = (n: number) => Math.round(n * 1000) / 1000;

export function bounds(shape: Point[]) {
  if (!shape.length) return { x: 0, y: 0, w: 0, h: 0 };
  const xs = shape.map((p) => p.x);
  const ys = shape.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

export function center(shape: Point[]) {
  const b = bounds(shape);
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
}

/** The usual field size of this map, so new fields match it. */
export function fieldSize(fields: Field[]) {
  const sizes = fields
    .map((f) => bounds(f.shape))
    .map((b) => Math.min(b.w, b.h))
    .filter((s) => s > 0)
    .sort((a, b) => a - b);
  return sizes[Math.floor(sizes.length / 2)] || 10;
}

export const move = (shape: Point[], dx: number, dy: number) =>
  shape.map((p) => ({ x: round(p.x + dx), y: round(p.y + dy) }));

/** Scales a shape into the given box. */
export function fit(shape: Point[], x: number, y: number, w: number, h: number) {
  const b = bounds(shape);
  return shape.map((p) => ({
    x: round(x + (b.w ? ((p.x - b.x) / b.w) * w : 0)),
    y: round(y + (b.h ? ((p.y - b.y) / b.h) * h : 0)),
  }));
}

const polygon = (sides: number, turn = 0): Point[] =>
  Array.from({ length: sides }, (_, i) => {
    const a = turn + (i / sides) * 2 * Math.PI;
    return { x: Math.cos(a), y: Math.sin(a) };
  });

export const SHAPES: Record<string, Point[]> = {
  Square: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }],
  Triangle: [{ x: 0.5, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }],
  Diamond: polygon(4),
  Hexagon: polygon(6),
  Circle: polygon(24),
};

function freeId(d: Draft, base: string) {
  const taken = new Set(d.fields.map((f) => f.id));
  if (!taken.has(base)) return base;
  let i = 2;
  while (taken.has(`${base}-${i}`)) i++;
  return `${base}-${i}`;
}

export function addField(d: Draft, type: string, at: Point) {
  const size = fieldSize(d.fields);
  const id = freeId(d, d.fields.length ? type : "go");
  const field: Field = {
    id,
    type,
    name: d.fields.length ? typeLabel(type) : "Start",
    color: FIELD_TYPES[type]?.color,
    shape: fit(SHAPES.Square, at.x - size / 2, at.y - size / 2, size, size),
    ...(type === "property" && { props: { price: 100, rent: 10 } }),
    ...(type === "tax" && { props: { amount: 100 } }),
  };
  const hasStart = d.fields.some((f) => f.id === d.start);
  return {
    id,
    draft: {
      ...d,
      start: hasStart ? d.start : id,
      fields: [...d.fields, field],
    },
  };
}

export function duplicateField(d: Draft, source: Field) {
  const id = freeId(d, source.id);
  const size = fieldSize(d.fields);
  const copy = {
    ...structuredClone(source),
    id,
    shape: move(source.shape, size * 0.4, size * 0.4),
  };
  return { id, draft: { ...d, fields: [...d.fields, copy] } };
}

export const updateField = (d: Draft, id: string, patch: Partial<Field>) => ({
  ...d,
  fields: d.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)),
});

export function renameField(d: Draft, from: string, to: string): Draft {
  const swap = (id: string) => (id === from ? to : id);
  return {
    ...updateField(d, from, { id: to }),
    start: swap(d.start),
    connections: d.connections.map((c) => ({
      ...c,
      from: swap(c.from),
      to: swap(c.to),
    })),
  };
}

export const removeField = (d: Draft, id: string): Draft => ({
  ...d,
  fields: d.fields.filter((f) => f.id !== id),
  connections: d.connections.filter((c) => c.from !== id && c.to !== id),
});

function compass(d: Draft, c: Connection) {
  const a = d.fields.find((f) => f.id === c.from);
  const b = d.fields.find((f) => f.id === c.to);
  if (!a || !b) return "path";
  const from = center(a.shape);
  const to = center(b.shape);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? "right" : "left";
  return dy >= 0 ? "down" : "up";
}

/** A crossing needs a unique direction on each way out, so fill in missing ones. */
function nameWays(d: Draft, from: string): Draft {
  const ways = d.connections.filter((c) => c.from === from);
  if (ways.length < 2) return d;
  const taken = new Set(ways.map((c) => c.direction).filter(Boolean));
  return {
    ...d,
    connections: d.connections.map((c) => {
      if (c.from !== from || c.direction) return c;
      const base = compass(d, c);
      let direction = base;
      for (let i = 2; taken.has(direction); i++) direction = `${base}-${i}`;
      taken.add(direction);
      return { ...c, direction };
    }),
  };
}

export function connect(d: Draft, from: string, to: string): Draft {
  if (from === to || d.connections.length >= MAX_CONNECTIONS) return d;
  if (d.connections.some((c) => c.from === from && c.to === to)) return d;
  return nameWays({ ...d, connections: [...d.connections, { from, to }] }, from);
}
