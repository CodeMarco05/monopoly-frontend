// Mirrors the backend API reference.

export type User = { id: string; username: string; display_name: string };

export type Stats = {
  games_played: number;
  games_won: number;
  games_lost: number;
  bankruptcies: number;
  properties_bought: number;
  rent_collected: number;
  rent_paid: number;
  games_started: number;
  dice_rolls: number;
  starts_passed: number;
  auctions_won: number;
  houses_built: number;
  taxes_paid: number;
  prison_visits: number;
};

export type Me = { user: User; stats: Stats };

export type Point = { x: number; y: number };

export type Field = {
  id: string;
  type: string;
  name: string;
  color?: string;
  /** Reference to an own 3D model, such as the URL of a glTF file. */
  model?: string;
  shape: Point[];
  props?: {
    price?: number;
    rent?: number;
    group?: string;
    house_cost?: number;
    house_rents?: number[];
    amount?: number;
  };
};

export type Connection = { from: string; to: string; direction?: string };

export type MapDefinition = {
  start: string;
  fields: Field[] | null;
  connections: Connection[] | null;
  settings?: Record<string, unknown>;
};

export type MapSummary = {
  id: string;
  owner_id: string;
  name: string;
  public: boolean;
  updated_at: string;
};

export type GameMap = MapSummary & {
  definition: MapDefinition;
  problems: string[] | null;
};

export type Game = {
  id: string;
  name: string;
  owner_id: string;
  private: boolean;
  max_players: number;
  status: "waiting" | "running" | "finished";
  created_at: string;
  map_id: string | null;
  winner_id: string | null;
};

export type GamePlayer = User & { seat: number };

/** `join_code` is only there for players. */
export type GameDetails = Game & { players: GamePlayer[]; join_code?: string };

/** What is behind a join code. */
export type Invite = Game & { player_count: number };

export type PlayerState = {
  /** Own turns still to end before something can be bought again. */
  cooldowns?: Record<string, number>;
  id: string;
  cash: number;
  position: string;
  lots: string[] | null;
  statuses: { name: string; since_turn: number; data?: unknown }[] | null;
  /** Values of this game; zeros may be missing. */
  stats?: Partial<Stats>;
};

export type GameState = {
  version: number;
  actor_id: string;
  action: string;
  created_at: string;
  standings?: Standing[] | null;
  state: {
    /** Best player first. */
    standings?: Standing[] | null;
    turn: number;
    current: number;
    rolled: boolean;
    last_roll: number[] | null;
    players: PlayerState[];
    phases: { name: string; data?: Record<string, unknown> }[] | null;
    /** What happened in this move, in order. */
    log?: LogEntry[] | null;
    data?: {
      houses?: Record<string, number>;
      trades?: Trades;
      damage?: Record<string, Damage>;
      loans?: { last_id: number; open: Loan[] | null };
      /** By player and crossing: the way taken next, or one paid for. */
      routes?: Record<string, Record<string, Route>>;
    };
  };
};

export type Option = { name: string; choices?: unknown };

export type Options = { version: number; options: Option[] | null };

/** One side of a trade. */
export type Bundle = { money?: number; lots?: string[] };

export type Trades = {
  last_id: number;
  open: { id: number; from: string; to: string; give: Bundle; take: Bundle }[] | null;
};

export type GameSetting = {
  key: string;
  type: "integer" | "boolean";
  group: string;
  label: string;
  description: string;
  default: number | boolean;
  min?: number;
  max?: number;
};

export type LogEntry = {
  type: string;
  player: string;
  other?: string;
  lot?: string;
  lots?: string[];
  from?: string;
  to?: string;
  amount?: number;
  percent?: number;
  dice?: number[];
  kind?: string;
  /** On the trade entries. */
  trade?: { id: number; from: string; to: string; give: Bundle; take: Bundle };
};

/** Left over from an attack; `until_turn` 0 means for the whole game. */
export type Damage = { percent: number; until_turn: number };

export type FieldDetails = {
  id: string;
  type: string;
  name: string;
  color?: string;
  model?: string;
  visitors: string[] | null;
  tax?: number;
  property?: {
    group?: string;
    owner_id: string | null;
    base_price: number;
    price: number;
    rent: number;
    houses: number;
    house_cost?: number;
    house_rents?: number[] | null;
    damage: Damage | null;
  };
};

export type Loan = { id: number; player: string; amount: number; discount_percent: number; payments: number[] };

export type LoanQuote = {
  amount: number;
  rounds: number;
  interest_rate: number;
  discount_percent: number;
  interest: number;
  total: number;
  payments: number[];
};

export type Standing = {
  player: string;
  rank: number;
  score: number;
  form: "ahead" | "even" | "behind";
  values: Record<string, number>;
  /** What each value added to or took from the score. */
  points?: Record<string, number>;
};

/** `GET /games/{id}/ranking`: how the standings came about, move by move. */
export type RankingHistory = {
  factors: { name: string; weight: number }[];
  history: { version: number; turn: number; standings: Standing[]; stats?: Record<string, Record<string, number>> }[];
};

export type Route = { next?: string; override?: string };
