"use client";

import { Button } from "@/components/ui/button";
import type { Connection, Option, Route } from "@/lib/types";
import { Icon } from "@/three/ui/icon";
import type { Target } from "./moves";

export const ROUTE_MOVES = ["set_route", "clear_route"];

type Crossing = {
  field: string;
  route?: Route;
  ways?: (string | { to?: string; direction?: string })[];
  cost_percent: number;
};

/**
 * Where you turn at the crossings. Each passing takes the next way in turn;
 * before rolling you can pay to go another one.
 */
export function Routes({
  options,
  routes,
  disabled,
  connections,
  cash,
  fieldName,
  onAct,
  onTarget,
}: {
  options: Option[];
  /** Of the board, in case the option leaves out where a way leads. */
  connections: Connection[];
  /** What you hold, to tell what another way would cost. */
  cash: number;
  /** Your own routes, by crossing. */
  routes: Record<string, Route>;
  disabled: boolean;
  fieldName: (id: string) => string;
  onAct: (action: string, params: unknown) => void;
  onTarget: (target: Target) => void;
}) {
  const crossings = (options.find((o) => o.name === "set_route")?.choices ?? []) as Crossing[];
  const clearable = (options.find((o) => o.name === "clear_route")?.choices ?? []) as string[];
  if (!crossings.length && !clearable.length) return null;

  const waysOf = (c: Crossing) => {
    const known = connections.filter((x) => x.from === c.field);
    const offered = c.ways?.length ? c.ways : known;
    return offered.flatMap((w) => {
      const direction = typeof w === "string" ? w : (w.direction ?? "");
      const to = (typeof w === "string" ? undefined : w.to) ?? known.find((x) => x.direction === direction)?.to;
      return to ? [{ to, direction, field: c.field }] : [];
    });
  };
  const ways = crossings.flatMap(waysOf);
  const at = (lot: string) => ways.find((w) => w.to === lot)!;
  const cost = crossings[0]?.cost_percent ?? 0;
  // A share of the cash you have when you get there, so only about this much.
  const price = `about ${Math.round((cash * cost) / 100)}`;
  /** The way that comes next in turn costs nothing. */
  const isNext = (field: string, direction: string) => {
    const crossing = crossings.find((c) => c.field === field);
    const next = (crossing?.route ?? routes[field])?.next ?? (crossing && waysOf(crossing)[0]?.direction);
    return direction === next;
  };

  return (
    <section aria-label="Crossings" className="flex flex-wrap items-center gap-2 text-xs">
      {crossings.map((c) => {
        const route = c.route ?? routes[c.field];
        const chosen = route?.override ?? route?.next;
        const own = waysOf(c);
        const way = own.find((w) => w.direction === chosen) ?? own[0];
        return (
          <p key={c.field} className="flex items-center gap-1">
            <span>
              At {fieldName(c.field)} → <strong>{way && fieldName(way.to)}</strong>
              {route?.override && !isNext(c.field, route.override) ? (
                <span className="font-semibold text-destructive"> · you pay {price} when you pass</span>
              ) : (
                <span className="text-muted-foreground"> · free</span>
              )}
            </span>
            {clearable.includes(c.field) && (
              <Button size="xs" variant="ghost" disabled={disabled} onClick={() => onAct("clear_route", { field: c.field })}>
                Undo
              </Button>
            )}
          </p>
        );
      })}
      {ways.length > 0 && (
        <Button
          variant="outline"
          className="h-11 px-4 text-base"
          disabled={disabled}
          title={`At crossings you take the ways in turn. Another way costs ${cost} % of your cash when you get there, now ${price}.`}
          onClick={() =>
            onTarget({
              action: "set_route",
              title: `Another way costs ${cost} % of your cash, ${price}`,
              lots: [...new Set(ways.map((w) => w.to))],
              label: (lot) => `${fieldName(lot)} · ${isNext(at(lot).field, at(lot).direction) ? "free" : `pay ${price}`}`,
              tag: (lot) => {
                const free = isNext(at(lot).field, at(lot).direction);
                return { free, text: free ? "FREE" : `PAY ≈ ${Math.round((cash * cost) / 100)}` };
              },
              params: (lot) => ({ field: at(lot).field, direction: at(lot).direction }),
            })
          }
        >
          <Icon name="flag" size={22} />
          Change my way
          <span className="rounded bg-muted px-1.5 text-xs font-normal">{cost} % · {price}</span>
        </Button>
      )}
    </section>
  );
}
