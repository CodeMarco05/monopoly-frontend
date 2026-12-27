"use client";

import type { Draft } from "@/lib/map-model";
import { NumberInput, selectClass } from "./inspector";

// Used until the server's defaults are loaded.
export const DEFAULT_SETTINGS: Record<string, unknown> = {
  start_cash: 1500,
  start_bonus: 200,
  bail_allowed: true,
  bail: 50,
  prison_turns: 3,
  prison_rent: true,
  build_without_group: false,
  loans_enabled: true,
  loan_max_debt: 0,
  loan_base_percent: 5,
  loan_round_percent: 1,
  loan_rank_discount_percent: 50,
  dice_count: 2,
  dice_sides: 6,
  double_bonus_on_start: false,
  doubles_roll_again: false,
  auto_routes: true,
  route_change_percent: 10,
  rent_percent: 100,
  double_rent_full_group: false,
  auctions_enabled: true,
  building_enabled: true,
  even_building: false,
  lucky_dice_enabled: false,
  lucky_dice_price: 100,
  lucky_dice_rolls: 2,
  lucky_dice_cooldown: 3,
  cheat_dice_enabled: false,
  cheat_dice_price: 150,
  cheat_dice_rolls: 2,
  cheat_dice_cooldown: 3,
  robber_enabled: false,
  robber_price: 200,
  robber_success_percent: 30,
  attack_enabled: false,
  attack_price: 250,
  attack_damage_percent: 50,
  attack_radius: 1,
  attack_turns: 10,
};

const LABELS: Record<string, string> = {
  start_cash: "Cash at the start",
  start_bonus: "Bonus for passing the start",
  bail_allowed: "Players may pay to leave prison",
  bail: "Bail",
  prison_turns: "Turns in prison",
  prison_rent: "Owners in prison receive rent",
  build_without_group: "Build without the whole group",
  loans_enabled: "Players can take loans",
  loan_max_debt: "Most a player may owe (0: no limit)",
  loan_base_percent: "Interest of every loan, percent",
  loan_round_percent: "Added interest per round, percent",
  loan_rank_discount_percent: "Interest discount for the last place, percent",
  dice_count: "Number of dice (1–10)",
  dice_sides: "Sides per die (2–100)",
  double_bonus_on_start: "Ending on the start pays twice",
  doubles_roll_again: "Doubles roll again",
  auto_routes: "Crossings decide by themselves",
  route_change_percent: "Cost of another way (% of cash)",
  rent_percent: "Rent in percent (0–1000)",
  double_rent_full_group: "A whole group doubles rent",
  auctions_enabled: "Unbought properties are auctioned",
  building_enabled: "Players can build houses",
  even_building: "Build evenly across a group",
  lucky_dice_enabled: "Lucky dice can be bought",
  lucky_dice_price: "Price of lucky dice",
  lucky_dice_rolls: "Strength of lucky dice (2–10)",
  lucky_dice_cooldown: "Lucky dice: turns to wait",
  cheat_dice_enabled: "Cheat dice can be bought",
  cheat_dice_price: "Price of cheat dice",
  cheat_dice_rolls: "Strength of cheat dice (2–10)",
  cheat_dice_cooldown: "Cheat dice: turns to wait",
  robber_enabled: "A robber can be hired",
  robber_price: "Price of a robber",
  robber_success_percent: "Robber success in percent (0–100)",
  attack_enabled: "Attacks can be called",
  attack_price: "Price of an attack",
  attack_damage_percent: "Attack damage in percent (1–100)",
  attack_radius: "Fields hit around the target (0–20)",
  attack_turns: "Turns damage lasts (0: whole game)",
};

export function Settings({
  draft,
  defaults,
  readOnly,
  onCommit,
}: {
  draft: Draft;
  defaults: Record<string, unknown>;
  readOnly: boolean;
  onCommit: (d: Draft) => void;
}) {
  const set = (key: string, value: unknown) => {
    const settings = { ...draft.settings, [key]: value };
    if (value === undefined) delete settings[key];
    onCommit({ ...draft, settings });
  };

  return (
    <fieldset disabled={readOnly} className="grid gap-3 sm:grid-cols-2">
      {Object.entries(defaults)
        // `rules` has no fixed form and none are built in: edit it as JSON.
        .filter(([, d]) => typeof d === "number" || typeof d === "boolean")
        .map(([key, fallback]) => {
          const value = draft.settings?.[key];
          return (
            <label key={key} className="flex flex-col gap-1 text-sm">
              {LABELS[key] ?? key.replaceAll("_", " ")}
              {typeof fallback === "boolean" ? (
                <select
                  className={selectClass}
                  value={value === undefined ? "" : String(value)}
                  onChange={(e) =>
                    set(
                      key,
                      e.target.value ? e.target.value === "true" : undefined,
                    )
                  }
                >
                  <option value="">Default ({fallback ? "yes" : "no"})</option>
                  <option value="true">Yes</option>
                  <option value="false">No</option>
                </select>
              ) : (
                <NumberInput
                  placeholder={`Default: ${fallback}`}
                  value={typeof value === "number" ? value : undefined}
                  onCommit={(v) => set(key, v)}
                />
              )}
            </label>
          );
        })}
    </fieldset>
  );
}
