import type { Field, MapDefinition, PlayerState } from "@/lib/types";

// A made-up board for the login screen.
const COLORS = ["#8b5a2b", "#0ea5e9", "#db2777", "#f97316"];
const NAMES = [
  "Start", "Mill Lane", "Harbor", "Old Gate", "Prison", "Market", "Tax", "Forge",
  "Garden", "Bridge", "Chapel", "High St", "Arrest", "Forum", "Castle", "Crown",
];
const SIDE = 4;

const cells = Array.from({ length: SIDE * 4 }, (_, i) => {
  const side = Math.floor(i / SIDE);
  const k = i % SIDE;
  return [[k, 0], [SIDE, k], [SIDE - k, SIDE], [0, SIDE - k]][side];
});

const fields: Field[] = cells.map(([cx, cy], i) => {
  const x = cx * 12;
  const y = cy * 12;
  const type =
    i === 4 ? "prison" : i === 12 ? "go_to_prison" : i === 6 ? "tax" : i === 0 || i === 8 ? "plain" : "property";
  return {
    id: `demo-${i}`,
    name: NAMES[i],
    type,
    color: COLORS[Math.floor(i / SIDE)],
    shape: [{ x, y }, { x: x + 10, y }, { x: x + 10, y: y + 10 }, { x, y: y + 10 }],
    props: type === "property" ? { price: 80 + ((i * 97) % 400), house_rents: [1, 2, 3, 4] } : undefined,
  };
});

export const DEMO_MAP: MapDefinition = {
  start: "demo-0",
  fields,
  connections: fields.map((f, i) => ({ from: f.id, to: fields[(i + 1) % fields.length].id })),
};

export const DEMO_PLAYERS: PlayerState[] = [
  { id: "a", cash: 0, position: "demo-2", statuses: [], lots: ["demo-1", "demo-3", "demo-9", "demo-14"] },
  { id: "b", cash: 0, position: "demo-10", statuses: [], lots: ["demo-5", "demo-11", "demo-15"] },
];

export const DEMO_HOUSES = { "demo-3": 4, "demo-5": 2, "demo-14": 3 };
