"use client";

// Who pays whom, read from left to right: payer, amount and reason, receiver.
import { useEffect, useState } from "react";
import { moneyFlow } from "@/lib/events";
import type { Bundle, LogEntry } from "@/lib/types";
import { useView } from "@/lib/view";
import { Icon, TokenIcon } from "@/three/ui/icon";

const WHY: Record<string, string> = {
  paid_rent: "Rent",
  salary: "Salary",
  loan_taken: "Loan",
  paid_tax: "Tax",
  bought: "Purchase",
  built: "House",
  bought_dice: "Dice",
  robber_hired: "Robber",
  attack: "Attack",
  left_prison: "Bail",
  auction_won: "Auction",
  route_taken: "Detour",
  loan_payment: "Instalment",
  loan_repaid: "Payoff",
};

/** Long enough to read, also when bots play fast. */
const STAYS = 3200;

function Party({ id, seatOf, name, color }: { id: string | null; seatOf: (id: string) => number; name: (id: string) => string; color: (id: string) => string }) {
  return (
    <div className="flex w-24 flex-col items-center gap-1">
      {id === null ? <Icon name="bank" size={52} /> : <TokenIcon seat={Math.max(0, seatOf(id))} color={color(id)} size={52} />}
      <span className="w-full truncate border-b-4 pb-0.5 text-center text-sm font-bold" style={{ borderColor: id === null ? "var(--muted-foreground)" : color(id) }}>
        {id === null ? "Bank" : name(id)}
      </span>
    </div>
  );
}

export function Payment({
  current,
  seatOf,
  name,
  color,
  meId,
  fieldName,
}: {
  /** Who is looking: the answer to an offer of theirs is shown too. */
  meId?: string;
  fieldName?: (id: string) => string;
  /** The entry being shown right now. */
  current?: LogEntry;
  seatOf: (id: string) => number;
  name: (id: string) => string;
  color: (id: string) => string;
}) {
  const [{ money, news }] = useView();
  const [last, setLast] = useState<{ entry: LogEntry; id: number }>();
  const [gone, setGone] = useState(0);
  const answered = (e: LogEntry) => (e.type === "trade_rejected" || e.type === "trade_accepted") && e.other === meId;
  if (current && (moneyFlow(current) || answered(current)) && last?.entry !== current) setLast({ entry: current, id: (last?.id ?? 0) + 1 });

  const id = last?.id;
  useEffect(() => {
    if (!id) return;
    // An answer to your offer has more to read.
    const timer = setTimeout(() => setGone(id), last.entry.type.startsWith("trade_") ? STAYS * 2 : STAYS);
    return () => clearTimeout(timer);
  }, [id, last?.entry.type]);

  if (!last || gone === last.id) return null;
  const party = { seatOf, name, color };
  if (answered(last.entry)) {
    if (!news) return null;
    const trade = last.entry.trade;
    const yes = last.entry.type === "trade_accepted";
    const side = (bundle?: Bundle) =>
      [...(bundle?.money ? [`${bundle.money} money`] : []), ...(bundle?.lots ?? []).map((l) => fieldName?.(l) ?? l)].join(", ") || "nothing";
    return (
      <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center px-2">
        <div key={last.id} role="alert" aria-label={yes ? "Trade accepted" : "Trade rejected"} className={`flex flex-col items-center gap-2 rounded-2xl border-2 ${yes ? "border-emerald-600" : "border-destructive"} bg-popover/95 px-5 py-3 text-popover-foreground shadow-2xl animate-in fade-in zoom-in-90`}>
          <div className="flex items-center gap-3">
            <Party id={last.entry.player} {...party} />
            <div className="flex w-32 flex-col items-center">
              <span aria-hidden className={`text-4xl leading-none font-bold ${yes ? "text-emerald-600" : "text-destructive"}`}>
                {yes ? "✓" : "✕"}
              </span>
              <span className={`text-xs font-bold tracking-widest uppercase ${yes ? "text-emerald-600" : "text-destructive"}`}>{yes ? "Deal" : "Said no"}</span>
            </div>
            <Party id={last.entry.other ?? null} {...party} />
          </div>
          {trade && (
            <p className="max-w-80 text-center text-sm">
              {yes ? "You gave" : "You offered"} <strong>{side(trade.give)}</strong> {yes ? "and got" : "for"} <strong>{side(trade.take)}</strong>.
            </p>
          )}
        </div>
      </div>
    );
  }
  const flow = moneyFlow(last.entry);
  if (!money || !flow) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center px-2">
      <div key={last.id} aria-label="Payment" role="group" className="flex items-center gap-3 rounded-2xl border-2 bg-popover/95 px-5 py-3 text-popover-foreground shadow-2xl animate-in fade-in zoom-in-90">
        <Party id={flow.from} {...party} />
        <div className="flex w-32 flex-col items-center">
          <span className="text-xs font-bold tracking-widest text-muted-foreground uppercase">{WHY[last.entry.type] ?? "Payment"}</span>
          <strong className="text-3xl leading-tight tabular-nums">{flow.amount}</strong>
          {/* coins run along the arrow, from the payer to the receiver */}
          <span aria-hidden className="pay-arrow relative mt-1 h-1.5 w-full rounded-full bg-muted">
            <i />
            <i />
            <i />
          </span>
        </div>
        <Party id={flow.to} {...party} />
      </div>
    </div>
  );
}
