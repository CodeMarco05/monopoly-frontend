// Which downloaded model (public/models, KayKit, CC0) stands for what.

export type Piece = {
  /** Files under /models. Several are stacked on top of each other. */
  files: string[];
  /** Loads this instead of `files`. */
  url?: string;
  /** Largest width or depth it may take; a field is 2 wide. */
  size: number;
  /** Largest height, for slim things like towers. */
  height?: number;
  at?: [number, number];
  turn?: number;
  /** Multiplies the colors, to tell repeated buildings apart. */
  tint?: string;
};

export type Assets = {
  /** `index` counts the properties, so neighbors never look alike. */
  property(index: number): Piece[];
  special: Record<"start" | "prison" | "tax" | "go_to_prison", Piece[]>;
  plain(index: number): Piece[];
  house: Piece;
  scenery: { files: string[]; size: number }[];
};

const medievalModel = (name: string, color = "blue") => `medieval/building_${name}_${color}`;

const MEDIEVAL_HOMES = [
  "home_A", "church", "windmill", "tavern", "blacksmith", "home_B",
  "tower_A", "watermill", "tower_B", "lumbermill", "barracks", "archeryrange", "mine",
];
const COLORS = ["blue", "red", "green", "yellow"];

const medieval: Assets = {
  property: (i) => [
    {
      files: [medievalModel(MEDIEVAL_HOMES[i % MEDIEVAL_HOMES.length], COLORS[(i + Math.floor(i / 4)) % 4])],
      size: 1.2,
      height: 1.2,
    },
  ],
  special: {
    start: [{ files: [medievalModel("castle")], size: 1.35, height: 1.25 }],
    prison: [
      { files: ["medieval/wall_straight_gate"], size: 1.05, at: [0.2, 0.15] },
      { files: [medievalModel("tower_B", "red")], size: 0.55, height: 1.15, at: [-0.6, -0.2] },
    ],
    tax: [{ files: [medievalModel("market", "yellow")], size: 1.4 }],
    go_to_prison: [{ files: [medievalModel("tower_catapult", "red")], size: 1.05, height: 1.25 }],
  },
  plain: (i) => [
    { files: [i % 2 ? "medieval/trees_A_medium" : medievalModel("well", "green")], size: i % 2 ? 1.3 : 0.9 },
  ],
  house: { files: [medievalModel("home_A", "red")], size: 0.34 },
  scenery: [
    { files: ["medieval/trees_A_large"], size: 2.2 },
    { files: ["medieval/trees_B_large"], size: 2.2 },
    { files: ["medieval/tree_single_A"], size: 0.8 },
    { files: ["medieval/rock_single_A"], size: 0.7 },
    { files: ["medieval/trees_A_medium"], size: 1.6 },
    { files: ["medieval/hills_A_trees"], size: 3.4 },
  ],
};

const CITY = ["A", "B", "C", "D", "E", "F", "G", "H"];
const CITY_TINTS = [undefined, "#ffd9b8", "#c9e3ff"];

const modern: Assets = {
  property: (i) => [
    {
      files: [`city/building_${CITY[i % CITY.length]}`],
      size: 1.15,
      height: 1.25,
      tint: CITY_TINTS[Math.floor(i / CITY.length) % CITY_TINTS.length],
    },
  ],
  special: {
    start: [
      { files: ["city/car_taxi"], size: 0.8, at: [-0.34, 0], turn: Math.PI / 2 },
      { files: ["city/car_sedan"], size: 0.8, at: [0.34, 0], turn: Math.PI / 2 },
      { files: ["city/trafficlight_A"], size: 0.5, height: 1.1, at: [-0.75, -0.4] },
      { files: ["city/trafficlight_A"], size: 0.5, height: 1.1, at: [0.75, -0.4] },
    ],
    prison: [
      { files: ["city/building_E"], size: 0.95, height: 1.1, at: [-0.2, -0.15], tint: "#8f96a3" },
      { files: ["city/watertower"], size: 0.55, height: 1.5, at: [0.55, -0.2] },
    ],
    tax: [{ files: ["city/building_H"], size: 1.2, height: 1.3, tint: "#f7df9c" }],
    go_to_prison: [
      { files: ["city/car_police"], size: 1.15, turn: 0.5, at: [0, 0.05] },
      { files: ["city/streetlight"], size: 0.5, height: 1.2, at: [-0.7, -0.4] },
    ],
  },
  plain: (i) => [
    { files: ["city/bench"], size: 0.7 },
    { files: ["city/bush"], size: 0.45, at: [-0.6, -0.3] },
    { files: ["city/bush"], size: 0.35, at: [0.6, -0.15] },
    { files: [i % 2 ? "city/firehydrant" : "city/streetlight"], size: 0.3, height: 1.1, at: [0.55, -0.45] },
  ],
  house: { files: ["city/building_A"], size: 0.32 },
  scenery: [
    { files: ["medieval/trees_A_large"], size: 2.2 },
    { files: ["city/bush"], size: 0.7 },
    { files: ["medieval/trees_B_large"], size: 2.2 },
    { files: ["medieval/tree_single_A"], size: 0.8 },
    { files: ["city/bush"], size: 0.5 },
    { files: ["medieval/trees_A_medium"], size: 1.6 },
  ],
};

const BASES = ["basemodule_A", "basemodule_B", "basemodule_C", "basemodule_D", "basemodule_E", "basemodule_garage", "cargodepot_A", "cargodepot_B"];
const ROOFS = ["roofmodule_solarpanels", "roofmodule_base", "roofmodule_cargo_A", "roofmodule_cargo_B", "roofmodule_cargo_C"];

const future: Assets = {
  // 40 combinations before one repeats.
  property: (i) => [
    { files: [`space/${BASES[i % BASES.length]}`, `space/${ROOFS[i % ROOFS.length]}`], size: 1.2, height: 1.15 },
  ],
  special: {
    start: [
      { files: ["space/landingpad_large"], size: 1.3 },
      { files: ["space/lander_A"], size: 0.8, height: 1.3 },
    ],
    prison: [{ files: ["space/structure_low"], size: 1.35, tint: "#ff9aa8" }],
    tax: [{ files: ["space/cargodepot_C"], size: 1.35, tint: "#ffd66b" }],
    go_to_prison: [{ files: ["space/lander_B"], size: 1.1, height: 1.4, tint: "#ff9aa8" }],
  },
  plain: (i) => [{ files: [`space/${["solarpanel", "rocks_A", "drill_structure"][i % 3]}`], size: 1.15, height: 1.3 }],
  house: { files: ["space/containers_A"], size: 0.36 },
  scenery: [
    { files: ["space/rocks_A"], size: 1.4 },
    { files: ["space/windturbine_tall"], size: 1.2 },
    { files: ["space/rocks_B"], size: 1.4 },
    { files: ["space/solarpanel"], size: 1.4 },
    { files: ["space/rock_A"], size: 0.9 },
    { files: ["space/spacetruck"], size: 1 },
  ],
};

/** The Roman world has no model pack; it is built in code. */
export const ASSETS = { medieval, modern, future, roman: undefined };
