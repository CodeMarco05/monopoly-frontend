"use client";

import { outside } from "@/lib/sizes";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { Bundle, Field, Option, Trades } from "@/lib/types";
import { FieldIcon, Icon, TokenIcon } from "@/three/ui/icon";

export const TRADE_MOVES = ["propose_trade", "accept_trade", "reject_trade", "cancel_trade"];

type Partner = { id: string; cash: number; lots: string[] | null };
type ProposeChoices = { cash: number; lots: string[] | null; partners: Partner[] | null };

type Table = {
  fields: Field[];
  houses?: Record<string, number>;
  playerName: (id: string) => string;
  /** Seat number and colour of a player. */
  seat: (id: string) => { index: number; color: string };
};

/** The offer ids a move allows; the server lists offers or their ids. */
function ids(options: Option[], name: string) {
  const choices = options.find((o) => o.name === name)?.choices;
  return new Set(
    (Array.isArray(choices) ? choices : []).map((c) =>
      typeof c === "number" ? c : (c as { id: number }).id,
    ),
  );
}

function property(fields: Field[], id: string) {
  const field = fields.find((f) => f.id === id);
  const order = fields.slice(0, field ? fields.indexOf(field) : 0).filter((f) => f.type === "property").length;
  return { field, order, name: field?.name ?? id };
}

function Deed({ id, table, picked, onToggle }: { id: string; table: Table; picked: boolean; onToggle: () => void }) {
  const { field, order, name } = property(table.fields, id);
  const built = table.houses?.[id] ?? 0;
  return (
    <button
      type="button"
      aria-pressed={picked}
      aria-label={name}
      onClick={onToggle}
      className={`relative flex flex-col items-center overflow-hidden rounded-xl border-2 bg-card pb-1.5 text-center transition hover:-translate-y-0.5 hover:shadow-lg ${picked ? "border-primary shadow-lg ring-2 ring-primary/40" : "border-border"}`}
    >
      <span className="h-2 w-full" style={{ background: field?.color ?? "#3b6fd4" }} />
      <FieldIcon id={id} order={order} price={field?.props?.price} size={72} />
      <span className="line-clamp-1 px-1 text-xs font-semibold">{name}</span>
      <span className="text-[0.65rem] text-muted-foreground tabular-nums">
        {field?.props?.price} · rent {field?.props?.house_rents?.[built - 1] ?? field?.props?.rent}
        {built > 0 && ` · ${built} ⌂`}
      </span>
      {picked && <span className="absolute top-3 right-1.5 grid size-5 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">✓</span>}
    </button>
  );
}

function Side({
  title,
  player,
  cash,
  lots,
  value,
  onChange,
  table,
}: {
  title: string;
  player: string;
  cash: number;
  lots: string[];
  value: Bundle;
  onChange: (b: Bundle) => void;
  table: Table;
}) {
  const picked = value.lots ?? [];
  const most = Math.max(0, cash);
  const setMoney = (n: number) => onChange({ ...value, money: Math.min(most, Math.max(0, Math.round(n))) || undefined });
  const { index, color } = table.seat(player);
  return (
    <fieldset aria-label={title} className="flex min-w-0 flex-col gap-2 rounded-2xl border-2 p-3" style={{ borderColor: color }}>
      <div className="flex items-center gap-2">
        <TokenIcon seat={index} color={color} size={34} />
        <span className="font-heading text-lg font-bold">{title}</span>
        <span className="ml-auto text-sm text-muted-foreground tabular-nums">has {cash}</span>
      </div>
      <div className="flex items-center gap-2">
        <Icon name="coins" size={30} />
        <input type="range" aria-label={`${title}: money slider`} min={0} max={most} step={1} value={value.money ?? 0} onChange={(e) => setMoney(Number(e.target.value))} className="min-w-0 flex-1 accent-primary" />
        <Input type="number" aria-label={`${title}: money`} min={0} max={most} className="w-24 text-right" placeholder="0" value={value.money ?? ""} onChange={(e) => setMoney(Number(e.target.value))} />
      </div>
      {lots.length ? (
        <div className="grid gap-2 [grid-template-columns:repeat(auto-fill,minmax(7rem,1fr))]">
          {lots.map((id) => (
            <Deed key={id} id={id} table={table} picked={picked.includes(id)} onToggle={() => onChange({ ...value, lots: picked.includes(id) ? picked.filter((l) => l !== id) : [...picked, id] })} />
          ))}
        </div>
      ) : (
        <p className="py-6 text-center text-sm text-muted-foreground">No properties.</p>
      )}
    </fieldset>
  );
}

const worth = (bundle: Bundle, table: Table) => {
  const parts = [...(bundle.money ? [`${bundle.money} money`] : []), ...(bundle.lots ?? []).map((id) => property(table.fields, id).name)];
  return parts.join(", ") || "nothing";
};

/** The trading table, over the whole screen. */
function Propose({
  choices,
  meId,
  disabled,
  onPropose,
  onClose,
  table,
  start,
}: {
  /** An offer already begun: whom to ask, and for which property. */
  start?: { to: string; lot: string };
  choices: ProposeChoices;
  meId: string;
  disabled: boolean;
  onPropose: (params: unknown) => void;
  onClose: () => void;
  table: Table;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  const partners = choices.partners ?? [];
  const [chosen, setTo] = useState(start?.to ?? "");
  const partner = partners.find((p) => p.id === chosen) ?? partners[0];
  const [give, setGive] = useState<Bundle>({});
  const [take, setTake] = useState<Bundle>(start ? { lots: [start.lot] } : {});
  // The game goes on while you think: drop what has changed hands since.
  const still = (bundle: Bundle, lots: string[], cash: number): Bundle => ({
    money: Math.min(bundle.money ?? 0, Math.max(0, cash)) || undefined,
    lots: bundle.lots?.filter((l) => lots.includes(l)),
  });
  const gives = still(give, choices.lots ?? [], choices.cash);
  const takes = still(take, partner?.lots ?? [], partner?.cash ?? 0);
  const empty = !gives.money && !gives.lots?.length && !takes.money && !takes.lots?.length;

  return (
    <dialog
      ref={ref}
      aria-label="Trade"
      onClose={onClose}
      onPointerDown={(e) => outside(e) && onClose()}
      className="inspect m-auto max-h-[94vh] w-[min(64rem,96vw)] rounded-2xl border bg-card p-0 text-card-foreground shadow-2xl"
    >
      <form
        className="flex max-h-[94vh] flex-col gap-3 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          onPropose({ to: partner.id, give: gives, take: takes });
          onClose();
        }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Icon name="swap" size={44} className="icon-float" />
          <h2 className="font-heading mr-2 text-2xl font-bold">Trade with</h2>
          <div role="radiogroup" aria-label="Trade with" className="flex flex-wrap gap-2">
            {partners.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={p.id === partner?.id}
                onClick={() => {
                  setTo(p.id);
                  setTake({});
                }}
                className={`flex items-center gap-1.5 rounded-xl border-2 px-2 py-1 text-sm font-semibold transition hover:-translate-y-0.5 ${p.id === partner?.id ? "bg-muted shadow" : "opacity-60"}`}
                style={{ borderColor: table.seat(p.id).color }}
              >
                <TokenIcon seat={table.seat(p.id).index} color={table.seat(p.id).color} size={30} />
                {table.playerName(p.id)}
              </button>
            ))}
          </div>
          <Button type="button" variant="ghost" className="ml-auto" onClick={onClose}>
            Close
          </Button>
        </div>
        {partner && (
          <div className="grid min-h-0 gap-3 overflow-y-auto md:grid-cols-2">
            <Side title="You give" player={meId} cash={choices.cash} lots={choices.lots ?? []} value={gives} onChange={setGive} table={table} />
            <Side title="You get" player={partner.id} cash={partner.cash} lots={partner.lots ?? []} value={takes} onChange={setTake} table={table} />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3 border-t pt-3">
          <p className="min-w-0 flex-1 text-sm">
            You give <strong>{worth(gives, table)}</strong> and get <strong>{worth(takes, table)}</strong>.
          </p>
          <Button type="submit" className="h-11 px-6 text-base" disabled={disabled || !partner || empty}>
            <Icon name="swap" size={24} />
            Send offer
          </Button>
        </div>
      </form>
    </dialog>
  );
}

function Pieces({ bundle, table }: { bundle: Bundle; table: Table }) {
  if (!bundle.money && !bundle.lots?.length) return <span className="text-muted-foreground">nothing</span>;
  return (
    <span className="flex flex-wrap items-center gap-1">
      {!!bundle.money && (
        <span className="flex items-center gap-0.5 font-semibold tabular-nums">
          <Icon name="coins" size={20} />
          {bundle.money}
        </span>
      )}
      {bundle.lots?.map((id) => {
        const { field, order, name } = property(table.fields, id);
        return (
          <span key={id} className="flex items-center rounded-md border-l-4 bg-muted pr-1.5 text-xs" style={{ borderColor: field?.color }}>
            <FieldIcon id={id} order={order} price={field?.props?.price} size={30} />
            {name}
          </span>
        );
      })}
    </span>
  );
}

/** The trading table opened for one property somebody else holds. */
export function TradeFor({
  start,
  options,
  meId,
  disabled,
  onAct,
  onClose,
  ...table
}: Table & {
  start: { to: string; lot: string };
  options: Option[];
  meId: string;
  disabled: boolean;
  onAct: (action: string, params?: unknown) => void;
  onClose: () => void;
}) {
  const propose = options.find((o) => o.name === "propose_trade")?.choices as ProposeChoices | undefined;
  const [known, setKnown] = useState(propose);
  if (propose && propose !== known) setKnown(propose);
  if (!known) return null;
  return <Propose start={start} choices={known} meId={meId} table={table} disabled={disabled || !propose} onPropose={(p) => onAct("propose_trade", p)} onClose={onClose} />;
}

/** Open offers, and the form for a new one. */
export function TradePanel({
  trades,
  options,
  meId,
  disabled,
  running,
  onAct,
  ...table
}: Table & {
  running: boolean;
  trades?: Trades;
  options: Option[];
  meId: string;
  disabled: boolean;
  onAct: (action: string, params?: unknown) => void;
}) {
  const [writing, setWriting] = useState(false);
  const propose = options.find((o) => o.name === "propose_trade")?.choices as ProposeChoices | undefined;
  // The moves are away for a moment after every move of the game; the open
  // window keeps what it last knew.
  const [known, setKnown] = useState(propose);
  if (propose && propose !== known) setKnown(propose);
  const offers = trades?.open ?? [];
  const can = {
    accept: ids(options, "accept_trade"),
    reject: ids(options, "reject_trade"),
    cancel: ids(options, "cancel_trade"),
  };
  // Never a blank tab: say why nothing can be offered.
  const blocked = !running
    ? "The game is over."
    : known && !known.partners?.length
      ? "There is nobody to trade with. Trading needs another player or a bot."
      : !propose
        ? "You cannot make an offer right now: you may have 5 open ones already."
        : undefined;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon name="swap" size={36} />
          Trading
        </CardTitle>
        <p className="text-xs text-muted-foreground">Offer money and properties at any time, up to 5 open offers.</p>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {blocked && <p className="text-sm text-muted-foreground">{blocked}</p>}
        {offers.map((o) => (
          <div key={o.id} className="flex flex-col gap-1.5 rounded-lg border p-2 text-sm">
            <p>
              <strong>{table.playerName(o.from)}</strong> offers <strong>{table.playerName(o.to)}</strong>
            </p>
            <Pieces bundle={o.give} table={table} />
            <p className="text-xs text-muted-foreground">in exchange for</p>
            <Pieces bundle={o.take} table={table} />
            <div className="flex gap-2">
              {(["accept", "reject", "cancel"] as const).map(
                (kind) =>
                  can[kind].has(o.id) && (
                    <Button key={kind} size="sm" variant={kind === "accept" ? "default" : "outline"} className="capitalize" disabled={disabled} onClick={() => onAct(`${kind}_trade`, { id: o.id })}>
                      {kind}
                    </Button>
                  ),
              )}
            </div>
          </div>
        ))}
        {!!known?.partners?.length && running && (
          <Button className="h-11 text-base" disabled={!propose} onClick={() => setWriting(true)}>
            <Icon name="swap" size={24} />
            Offer a trade
          </Button>
        )}
        {writing && known && running && (
          <Propose choices={known} meId={meId} table={table} disabled={disabled || !propose} onPropose={(p) => onAct("propose_trade", p)} onClose={() => setWriting(false)} />
        )}
      </CardContent>
    </Card>
  );
}
