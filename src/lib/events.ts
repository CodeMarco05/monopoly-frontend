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
