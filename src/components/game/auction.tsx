"use client";

// The auction stays at the bottom of the board from the first bid to the last:
// its size never changes, so nothing jumps when somebody bids.
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Option } from "@/lib/types";
import { Icon, TokenIcon } from "@/three/ui/icon";

export function Auction({
  lot,
  color,
  price,
  high,
  bidder,
  passed,
  players,
  meId,
  bid,
  canPass,
  disabled,
  playerName,
  onBid,
  onPass,
}: {
  lot: string;
  /** Of the street group. */
  color: string;
  price?: number;
  high: number;
  bidder?: string;
  passed: string[];
  players: { id: string; cash: number; color: string; seat: number }[];
  meId: string;
  /** Your bid, when it is offered to you. */
  bid?: Option;
  canPass: boolean;
  disabled: boolean;
  playerName: (id: string) => string;
  onBid: (amount: number) => void;
  onPass: () => void;
}) {
  const [typed, setTyped] = useState("");
  const range = bid?.choices as { min: number; max: number } | undefined;
  const min = range?.min ?? high + 1;
  const max = range?.max ?? players.find((p) => p.id === meId)?.cash ?? 0;
  // A typed amount that was overtaken no longer counts.
  const amount = Number(typed) >= min ? Number(typed) : min;
  const out = disabled || !bid;
  const leader = players.find((p) => p.id === bidder);

  return (
    <section aria-label="Auction" className="absolute inset-x-0 bottom-2 z-30 flex justify-center px-2">
      <div className="flex w-[34rem] max-w-full flex-col gap-2 overflow-hidden rounded-2xl border-2 bg-popover text-popover-foreground shadow-2xl" style={{ borderColor: color }}>
        <header className="flex items-center gap-2 px-3 py-1.5 text-white" style={{ background: color }}>
          <Icon name="gavel" size={30} />
          <span className="text-xs font-bold tracking-widest uppercase">Auction</span>
          <strong className="font-heading min-w-0 flex-1 truncate text-lg">{lot}</strong>
          {price !== undefined && <span className="shrink-0 text-xs">worth {price}</span>}
        </header>

        <div className="grid grid-cols-[10rem_minmax(0,1fr)] gap-3 px-3">
          <div role="status" className="flex h-[4.5rem] flex-col items-center justify-center rounded-xl bg-muted">
            <span className="text-xs text-muted-foreground">{leader ? "Highest bid" : "No bid yet"}</span>
            <strong key={high} className="text-3xl leading-none tabular-nums animate-in zoom-in-75">
              {leader ? high : "–"}
            </strong>
            <span className="w-full truncate px-1 text-center text-xs font-semibold" style={{ color: leader?.color }}>
              {leader ? playerName(leader.id) : "be the first"}
            </span>
          </div>
          <ul className="flex h-[4.5rem] flex-wrap content-center gap-1.5 overflow-y-auto">
            {players.map((p) => (
              <li
                key={p.id}
                className={`flex w-[6.5rem] items-center gap-1 rounded-lg border-2 px-1 py-0.5 text-xs ${passed.includes(p.id) ? "opacity-40" : ""}`}
                style={{ borderColor: p.id === bidder ? p.color : "transparent" }}
              >
                <TokenIcon seat={p.seat} color={p.color} size={22} />
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{playerName(p.id)}</span>
                  <span className="block text-muted-foreground tabular-nums">{passed.includes(p.id) ? "passed" : p.cash}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <form
          className="flex items-center gap-2 px-3 pb-3"
          onSubmit={(e) => {
            e.preventDefault();
            onBid(amount);
            setTyped("");
          }}
        >
          {[0, 10, 50, 100].map((more) => (
            <Button key={more} type="button" size="sm" variant="outline" className="flex-1 tabular-nums" disabled={out || min + more > max} onClick={() => setTyped(String(min + more))}>
              {min + more}
            </Button>
          ))}
          <Input type="number" aria-label="Bid amount" className="w-24 text-center text-base" min={min} max={max} step={1} placeholder={String(min)} value={typed} onChange={(e) => setTyped(e.target.value)} />
          <Button type="submit" className="h-10 w-28 text-base" disabled={out || amount > max}>
            Bid {amount}
          </Button>
          <Button type="button" variant="secondary" className="h-10" disabled={disabled || !canPass} onClick={onPass}>
            Pass
          </Button>
        </form>
      </div>
    </section>
  );
}
