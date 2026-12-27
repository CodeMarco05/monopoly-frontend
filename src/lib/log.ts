import type { LogEntry } from "./types";

/** One thing that happened, in words. Unknown types are ignored. */
export function describe(
  e: LogEntry,
  player: (id: string) => string,
  field: (id: string) => string,
): string | undefined {
  const who = player(e.player);
  const lot = e.lot ? field(e.lot) : "";
  const other = e.other ? player(e.other) : "";
  const special = e.kind === "lucky" || e.kind === "cheat" ? ` with ${e.kind} dice` : "";
  const text: Record<string, string> = {
    rolled: `${who} rolled ${e.dice?.join(" and ")}${special}`,
    salary: `${who} received ${e.amount}`,
    paid_rent: `${who} paid ${other} ${e.amount} rent for ${lot}`,
    paid_tax: `${who} paid ${e.amount} tax`,
    sent_to_prison: `${who} is sent to prison`,
    left_prison: e.kind === "bail" ? `${who} paid ${e.amount} bail` : `${who} has served and is free`,
    bought: `${who} bought ${lot} for ${e.amount}`,
    skipped: `${who} did not buy ${lot}`,
    auction_started: `${lot} goes to auction`,
    bid: `${who} bids ${e.amount}`,
    passed: `${who} passes`,
    auction_won: `${who} won ${lot} for ${e.amount}`,
    auction_unsold: `Nobody bid on ${lot}`,
    built: `${who} built a house on ${lot}`,
    loan_taken: `${who} borrowed ${e.amount}${e.percent ? ` with ${e.percent} % off the interest` : ""}`,
    loan_payment: `${who} paid an instalment of ${e.amount}`,
    loan_repaid: `${who} paid off a loan: ${e.amount}`,
    bought_dice: `${who} bought ${e.kind} dice`,
    robber_hired: `${who} hired a robber`,
    robbery_failed: "The robbery failed",
    lot_stolen: `${who}'s robber took ${lot} from ${other}`,
    house_destroyed: `${who}'s robber destroyed a house of ${other} on ${lot}`,
    trade_proposed: `${who} offered ${other} a trade`,
    trade_accepted: `${who} accepted the trade with ${other}`,
    trade_rejected: `${who} rejected the trade with ${other}`,
    trade_cancelled: `${who} withdrew the offer`,
    route_taken:
      e.kind === "paid"
        ? `${who} paid ${e.amount} to turn towards ${field(e.to ?? "")}`
        : `${who} turns towards ${field(e.to ?? "")}`,
    turn_started: `${who}'s turn`,
    attack: `${who} attacked ${lot}: ${e.percent} % off ${e.lots?.length ?? 1} fields`,
    value_restored: `Damage repaired on ${e.lots?.map(field).join(", ")}`,
  };
  return text[e.type];
}
