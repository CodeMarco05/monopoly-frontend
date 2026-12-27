// What a log entry means for the eye: its picture and where money goes.
import type { IconName } from "@/three/ui/icon-models";
import type { LogEntry } from "./types";

const ICONS: Record<string, IconName> = {
  rolled: "dice",
  salary: "coins",
  paid_rent: "key",
  paid_tax: "coins",
  sent_to_prison: "lock",
  left_prison: "door",
  bought: "house",
  auction_started: "gavel",
  bid: "gavel",
  auction_won: "gavel",
  built: "hammer",
  loan_taken: "bank",
  loan_payment: "bank",
  loan_repaid: "bank",
  bought_dice: "dice",
  robber_hired: "lock",
  lot_stolen: "lock",
  house_destroyed: "bin",
  attack: "bin",
  trade_proposed: "swap",
  trade_accepted: "swap",
  route_taken: "flag",
  turn_started: "hourglass",
};

export const eventIcon = (e: LogEntry): IconName => ICONS[e.type] ?? "star";

/** Who pays whom. `null` is the bank. */
export function moneyFlow(e: LogEntry): { from: string | null; to: string | null; amount: number } | undefined {
  if (!e.amount) return;
  const amount = e.amount;
  switch (e.type) {
    case "paid_rent":
      return { from: e.player, to: e.other ?? null, amount };
    case "salary":
    case "loan_taken":
      return { from: null, to: e.player, amount };
    case "paid_tax":
    case "bought":
    case "built":
    case "bought_dice":
    case "robber_hired":
    case "attack":
    case "left_prison":
    case "auction_won":
    case "route_taken":
    case "loan_payment":
    case "loan_repaid":
      return { from: e.player, to: null, amount };
  }
}

const MEANING: Record<string, string> = {
  salary: "The bonus for coming past Start.",
  paid_rent: "Whoever stops on a field pays its owner.",
  paid_tax: "Tax goes to the bank.",
  sent_to_prison: "Stays there until bail is paid or the turns are served.",
  left_prison: "Free to roll again.",
  bought: "Others now pay rent here.",
  skipped: "It stays unsold.",
  auction_started: "Everyone can bid. The highest bid gets it.",
  auction_won: "Others now pay rent here.",
  built: "The rent here goes up.",
  bought_dice: "Better throws until the turn ends.",
  robber_hired: "Will the robbery work?",
  robbery_failed: "Nothing is taken, and the robber's price is lost.",
  lot_stolen: "The property and its houses now belong to the thief.",
  house_destroyed: "One house is gone, so the rent drops.",
  attack: "Price and rent are cut on the fields that were hit.",
  value_restored: "Price and rent are back to normal.",
  loan_taken: "Paid back in instalments at the end of each turn.",
  loan_payment: "The instalment of this turn.",
  loan_repaid: "This debt is gone.",
  trade_proposed: "It waits for an answer in the Trade tab.",
  trade_accepted: "Money and properties changed hands.",
  route_taken: "Turning at a crossing.",
};

/** What an entry means for the game, in one sentence. */
export const meaning = (e: LogEntry) => MEANING[e.type];
