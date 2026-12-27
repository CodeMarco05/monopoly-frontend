// Ready-made house rules. Only rules the server offers are sent, within its limits.
import type { GameSetting } from "./types";

export type Rules = Record<string, number | boolean>;

export const PRESETS = {
  classic: {
    name: "Classic",
    text: "The rules of the map, as they are.",
    icon: "house",
    rules: {},
  },
  hard: {
    name: "Hard",
    text: "Little money, steep rents, expensive loans.",
    icon: "lock",
    rules: {
      start_cash: 800,
      start_bonus: 100,
      rent_percent: 150,
      bail: 150,
      prison_turns: 4,
      loan_base_percent: 15,
      loan_round_percent: 3,
      loan_rank_discount_percent: 20,
    },
  },
  party: {
    name: "Party",
    text: "Lots of money, extra rolls, quick releases.",
    icon: "trophy",
    rules: {
      start_cash: 2500,
      start_bonus: 400,
      doubles_roll_again: true,
      double_bonus_on_start: true,
      lucky_dice_enabled: true,
      lucky_dice_price: 50,
      build_without_group: true,
      bail: 25,
      prison_turns: 1,
    },
  },
  chaos: {
    name: "Chaos",
    text: "Robbers, raids, three dice and double rent.",
    icon: "bin",
    rules: {
      robber_enabled: true,
      robber_success_percent: 60,
      attack_enabled: true,
      attack_damage_percent: 75,
      attack_radius: 3,
      lucky_dice_enabled: true,
      cheat_dice_enabled: true,
      doubles_roll_again: true,
      dice_count: 3,
      rent_percent: 200,
    },
  },
} as const;

export type PresetId = keyof typeof PRESETS;

/** The preset as changes against this map's defaults. */
export function presetRules(id: PresetId, settings: GameSetting[]): Rules {
  const rules: Rules = {};
  for (const [key, wanted] of Object.entries(PRESETS[id].rules as Rules)) {
    const s = settings.find((x) => x.key === key);
    if (!s) continue;
    const value =
      typeof wanted === "number" ? Math.min(s.max ?? wanted, Math.max(s.min ?? wanted, wanted)) : wanted;
    if (value !== s.default) rules[key] = value;
  }
  return rules;
}

export function sameRules(a: Rules, b: Rules) {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => a[k] === b[k]);
}
