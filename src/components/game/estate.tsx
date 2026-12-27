"use client";

// Everything you own, by street group, with building in one click.
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Field, Trades } from "@/lib/types";
import { Icon } from "@/three/ui/icon";

type Buyer = { id: string; cash: number; lots: string[] | null };
type Person = (id: string) => { name: string; color: string };

/** Offers one property for money, first to those who collect its street. */
function Sell({
  field,
  street,
  buyers,
  person,
  disabled,
  onSell,
}: {
  field: Field;
  street: Field[];
  buyers: Buyer[];
  person: Person;
  disabled: boolean;
  onSell: (to: string, price: number) => void;
}) {
  const [typed, setTyped] = useState("");
  const price = Math.max(1, Math.round(Number(typed) || (field.props?.price ?? 1)));
  const held = (b: Buyer) => street.filter((f) => b.lots?.includes(f.id)).length;
  const keen = buyers.filter((b) => held(b) > 0).sort((a, b) => held(b) - held(a));
  return (
    <div className="flex flex-col gap-1 rounded-lg bg-muted p-1.5 text-xs">
      <label className="flex items-center gap-2">
        Price
        <Input type="number" min={1} className="h-7 w-24 text-right" placeholder={String(field.props?.price ?? "")} value={typed} onChange={(e) => setTyped(e.target.value)} />
        <span className="text-muted-foreground">worth {field.props?.price}</span>
      </label>
      {!keen.length && <p className="text-muted-foreground">Nobody else collects this street. You can still ask anyone.</p>}
      {(keen.length ? keen : buyers).map((b) => (
        <p key={b.id} className="flex items-center gap-1.5">
          <span className="size-2 rounded-full" style={{ background: person(b.id).color }} />
          <span className="min-w-0 flex-1 truncate">
            <strong>{person(b.id).name}</strong> has {held(b)} of {street.length} · {b.cash} cash
          </span>
          <Button size="xs" disabled={disabled || b.cash < price} aria-label={`Offer ${field.name} to ${person(b.id).name}`} onClick={() => onSell(b.id, price)}>
            {b.cash < price ? "cannot pay" : "Offer"}
          </Button>
        </p>
      ))}
    </div>
  );
}

export function Estate({
  fields,
  lots,
  houses,
  buildable,
  cash,
  disabled,
  selected,
  onSelect,
  onBuild,
  ownerOf,
  onTrade,
  buyers,
  offers,
  person,
  onSell,
  onClose,
}: {
  /** Whom you can make an offer now. */
  buyers: Buyer[];
  /** Open offers, to show what is already on the table. */
  offers: NonNullable<Trades["open"]>;
  person: Person;
  onSell: (to: string, lot: string, price: number) => void;
  /** Who else holds a property. */
  ownerOf: (lot: string) => { id: string; name: string; color: string } | undefined;
  /** Left out when you cannot make an offer now. */
  onTrade?: (to: string, lot: string) => void;
  fields: Field[];
  /** What you own. */
  lots: string[];
  houses: Record<string, number>;
  /** Where the game lets you add a house right now. */
  buildable: string[];
  cash: number;
  disabled: boolean;
  selected?: string;
  onSelect: (lot: string) => void;
  onBuild: (lot: string) => void;
  onClose: () => void;
}) {
  const [selling, setSelling] = useState<string>();
  const properties = fields.filter((f) => f.type === "property");
  const key = (f: Field) => f.color || f.props?.group || "";
  const groups = [...new Set(properties.filter((f) => lots.includes(f.id)).map(key))];

  return (
    <section aria-label="My properties" className="flex min-h-0 flex-1 flex-col gap-2 rounded-xl border bg-card p-2 text-sm">
      <header className="flex items-center gap-2">
        <Icon name="house" size={26} />
        <h2 className="font-heading font-bold">My properties</h2>
        <span className="ml-auto text-xs text-muted-foreground tabular-nums">cash {cash}</span>
        <Button size="sm" variant="ghost" onClick={onClose}>
          Done
        </Button>
      </header>
      <p className="text-xs text-muted-foreground">
        {buildable.length ? "Click a property marked in green, on the map or here, to add a house." : "You cannot build right now: that works on your turn, where the rules allow it."}
      </p>
      {!lots.length && <p>You own nothing yet.</p>}
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
        {groups.map((group) => {
          const street = properties.filter((f) => key(f) === group);
          const mine = street.filter((f) => lots.includes(f.id));
          return (
            <div key={group} className="rounded-lg border-l-4 pl-2" style={{ borderColor: street[0]?.color || "var(--border)" }}>
              <p className="text-xs text-muted-foreground">
                {mine.length === street.length ? "Whole group" : `${mine.length} of ${street.length} in this group`}
              </p>
              <ul className="flex flex-col gap-1">
                {mine.map((f) => {
                  const count = houses[f.id] ?? 0;
                  const rent = count ? f.props?.house_rents?.[count - 1] : f.props?.rent;
                  const max = f.props?.house_rents?.length ?? 0;
                  const open = offers.filter((o) => o.give.lots?.includes(f.id));
                  return (
                    <li key={f.id} className={`flex flex-wrap items-center gap-2 rounded-lg px-1 py-0.5 ${selected === f.id ? "bg-primary/20" : ""}`}>
                      <button type="button" className="min-w-0 flex-1 cursor-pointer text-left" onClick={() => onSelect(f.id)}>
                        <span className="block truncate font-semibold">{f.name}</span>
                        <span className="block text-xs text-muted-foreground tabular-nums">
                          rent {rent ?? 0} · {"⌂".repeat(count) || "no house"}
                        </span>
                      </button>
                      {buildable.includes(f.id) ? (
                        <Button size="sm" className="bg-emerald-600 text-white hover:bg-emerald-700" disabled={disabled} aria-label={`Build on ${f.name}`} onClick={() => onBuild(f.id)}>
                          <Icon name="hammer" size={18} />
                          {f.props?.house_cost ?? ""}
                        </Button>
                      ) : (
                        max > 0 && count >= max && <span className="text-xs text-muted-foreground">full</span>
                      )}
                      <Button size="sm" variant={selling === f.id ? "default" : "outline"} aria-expanded={selling === f.id} aria-label={`Sell ${f.name}`} onClick={() => setSelling(selling === f.id ? undefined : f.id)}>
                        <Icon name="coins" size={18} />
                        Sell
                      </Button>
                      {open.map((o) => (
                        <p key={o.id} className="w-full text-xs text-amber-600">
                          Offered to {person(o.to).name} for {o.take.money ?? 0}: waiting for an answer.
                        </p>
                      ))}
                      {selling === f.id && (
                        <div className="w-full">
                          {buyers.length ? (
                            <Sell
                              field={f}
                              street={street}
                              buyers={buyers}
                              person={person}
                              disabled={disabled}
                              onSell={(to, price) => {
                                onSell(to, f.id, price);
                                setSelling(undefined);
                              }}
                            />
                          ) : (
                            <p className="text-xs text-muted-foreground">You cannot make an offer right now.</p>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
              {/* what is missing for the whole group, and who has it */}
              {mine.length < street.length && (
                <ul className="mt-1 flex flex-col gap-1">
                  {street
                    .filter((f) => !lots.includes(f.id))
                    .map((f) => {
                      const owner = ownerOf(f.id);
                      return (
                        <li key={f.id} className={`flex items-center gap-2 rounded-lg border border-dashed px-1 py-0.5 ${selected === f.id ? "bg-primary/20" : ""}`}>
                          <button type="button" className="min-w-0 flex-1 cursor-pointer text-left" onClick={() => onSelect(f.id)}>
                            <span className="block truncate">{f.name}</span>
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              {owner && <span className="size-2 rounded-full" style={{ background: owner.color }} />}
                              {owner ? `${owner.name} has it` : "nobody has it yet"}
                            </span>
                          </button>
                          {owner && onTrade && (
                            <Button size="sm" variant="outline" disabled={disabled} aria-label={`Offer a trade for ${f.name}`} onClick={() => onTrade(owner.id, f.id)}>
                              <Icon name="swap" size={18} />
                              Trade
                            </Button>
                          )}
                        </li>
                      );
                    })}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
