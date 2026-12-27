import { bounds, center, fieldSize, toDraft } from "@/lib/map-model";
import type { Field, MapDefinition } from "@/lib/types";

/** World size of a usual field, whatever units the map uses. */
export const TILE = 2;
export const TILE_HEIGHT = 0.16;
/** Extra room between fields. */
export const SPREAD = 1.2;

export type Spot = {
  field: Field;
  x: number;
  z: number;
  /** Corners relative to the field's center, as [x, z]. */
  corners: [number, number][];
  /** Room for a model in the middle. */
  room: number;
};

export type Layout = ReturnType<typeof layoutBoard>;

/** Maps the flat map onto the ground plane: map x → x, map y → z. */
export function layoutBoard(definition: MapDefinition) {
  const draft = toDraft(definition);
  const fields = draft.fields.filter((f) => f.shape.length >= 3);
  const scale = TILE / fieldSize(fields);
  const all = bounds(fields.flatMap((f) => f.shape));
  const mid = { x: all.x + all.w / 2, y: all.y + all.h / 2 };

  const spots = fields.map((field): Spot => {
    const c = center(field.shape);
    const box = bounds(field.shape);
    return {
      field,
      x: (c.x - mid.x) * scale * SPREAD,
      z: (c.y - mid.y) * scale * SPREAD,
      corners: field.shape.map((p) => [
        (p.x - c.x) * scale * 0.96,
        (p.y - c.y) * scale * 0.96,
      ]),
      room: Math.min(Math.min(box.w, box.h) * scale, TILE * 1.5),
    };
  });

  return {
    spots,
    byId: new Map(spots.map((s) => [s.field.id, s])),
    connections: draft.connections,
    start: draft.start,
    radius: Math.max(Math.hypot(all.w, all.h) * scale * SPREAD * 0.5, TILE * 2),
  };
}

/** Deterministic random numbers, so every field always looks the same. */
export function seeded(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

/** Shortest way along the connections, to animate a move. */
export function route(layout: Layout, from: string, to: string): string[] {
  const previous = new Map<string, string>([[from, from]]);
  const queue = [from];
  for (let i = 0; i < queue.length && !previous.has(to); i++) {
    for (const c of layout.connections) {
      if (c.from !== queue[i] || previous.has(c.to)) continue;
      previous.set(c.to, c.from);
      queue.push(c.to);
    }
  }
  // Too far to be a normal move (or no way): jump there.
  const path = [to];
  while (previous.has(path[0]) && path[0] !== from) {
    path.unshift(previous.get(path[0])!);
  }
  return path[0] === from && path.length <= 24 ? path : [from, to];
}
