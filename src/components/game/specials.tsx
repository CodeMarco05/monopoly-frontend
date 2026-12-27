"use client";

import { outside } from "@/lib/sizes";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Option } from "@/lib/types";
import { Icon } from "@/three/ui/icon";
import type { IconName } from "@/three/ui/icon-models";
import type { Target } from "./moves";

type Choices = {
  price: number;
  success_percent?: number;
  percent?: number;
  radius?: number;
  turns?: number;
  lots?: string[];
};

/** What each special move does, in one or two sentences. */
const SPECIALS: Record<string, { name: string; icon: IconName; button: string; text: (c: Choices) => string }> = {
  buy_lucky_dice: {
    name: "Lucky dice",
    icon: "star",
    button: "Buy for",
    text: () => "The dice are thrown several times and the highest result counts. Lasts for this turn.",
  },
  buy_cheat_dice: {
    name: "Cheat dice",
    icon: "dice",
    button: "Buy for",
    text: () =>
      "The dice are thrown several times and the throw least likely to cost you (rent, tax, prison) counts. Better odds, no guarantee. Lasts for this turn.",
  },
  buy_robber: {
    name: "Robber",
    icon: "lock",
    button: "Hire for",
    text: (c) =>
      `${c.success_percent} % chance to take a random property of another player, or to wreck one of their houses. You pay even if it fails.`,
  },
  buy_attack: {
    name: "Attack",
    icon: "bin",
    button: "Attack for",
    text: (c) =>
      `A property and everything within ${c.radius} ${c.radius === 1 ? "field" : "fields"} lose ${c.percent} % of price and rent ${c.turns ? `for ${c.turns} turns` : "for good"}. Can hit your own too.`,
  },
};

export const SPECIAL_MOVES = Object.keys(SPECIALS);

/** One button that opens the special moves as cards. */
export function Specials({
  options,
  disabled,
  atRisk,
  onAct,
  onTarget,
  cooldowns,
  settings,
}: {
  /** Own turns that still have to end before dice can be bought again. */
  cooldowns: Record<string, number>;
  settings: Record<string, unknown>;
  options: Option[];
  disabled: boolean;
  /** Properties of the others, which a robber could hit. */
  atRisk: string[];
  onAct: (action: string) => void;
  onTarget: (target: Target) => void;
}) {
  const [open, setOpen] = useState(false);
  const offered = options.filter((o) => o.name in SPECIALS);
  // Dice that are cooling down are not offered, but still worth showing.
  const waiting = Object.keys(SPECIALS).filter(
    (name) => cooldowns[name.replace("buy_", "")] && !offered.some((o) => o.name === name),
  );
  if (!offered.length && !waiting.length) return null;

  function use(name: string, c: Choices) {
    setOpen(false);
    if (name === "buy_attack") {
      onTarget({
        action: name,
        title: `Attack for ${c.price}: choose a property`,
        lots: c.lots ?? [],
        radius: c.radius,
        percent: c.percent,
        params: (lot) => ({ lot }),
      });
    } else if (name === "buy_robber" && atRisk.length) {
      onTarget({
        action: name,
        title: "The robber picks one of these at random. Click any to send it",
        lots: atRisk,
        params: () => undefined,
      });
    } else onAct(name);
  }

  return (
    <>
      <Button variant="outline" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <Icon name="star" size={24} />
        Special moves
        <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{offered.length}</span>
        {!!waiting.length && <Icon name="hourglass" size={18} />}
      </Button>
      {open && (
        <Cards onClose={() => setOpen(false)}>
          {offered.map((o, i) => {
            const special = SPECIALS[o.name];
            const c = o.choices as Choices;
            return (
              <li
                key={o.name}
                className="rule flex flex-col items-center gap-2 rounded-xl border p-4 text-center"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <Icon name={special.icon} size={84} className="icon-float" />
                <h3 className="font-heading text-lg font-semibold">{special.name}</h3>
                <p className="flex-1 text-sm text-muted-foreground">{special.text(c)}</p>
                {o.name.endsWith("_dice") && (
                  <p className="text-xs text-muted-foreground">
                    Then {String(settings[`${o.name.replace("buy_", "")}_cooldown`] ?? 3)} turns of waiting.
                  </p>
                )}
                <Button className="w-full" disabled={disabled} onClick={() => use(o.name, c)}>
                  {special.button} {c.price}
                </Button>
              </li>
            );
          })}
          {waiting.map((name) => {
            const special = SPECIALS[name];
            const turns = cooldowns[name.replace("buy_", "")];
            return (
              <li key={name} className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-4 text-center">
                <Icon name={special.icon} size={84} className="opacity-40 grayscale" />
                <h3 className="font-heading text-lg font-semibold text-muted-foreground">{special.name}</h3>
                <p className="flex-1 text-sm text-muted-foreground">
                  Cooling down: ready again after {turns} of your {turns === 1 ? "turn" : "turns"} {turns === 1 ? "ends" : "end"}.
                </p>
                <Button className="w-full" disabled>
                  <Icon name="hourglass" size={20} />
                  {turns}
                </Button>
              </li>
            );
          })}
        </Cards>
      )}
    </>
  );
}

function Cards({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  return (
    <dialog
      ref={ref}
      aria-label="Special moves"
      onClose={onClose}
      onPointerDown={(e) => outside(e) && onClose()}
      className="inspect m-auto max-h-[92vh] w-[min(56rem,94vw)] rounded-2xl border bg-card p-0 text-card-foreground shadow-2xl"
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-center">
          <h2 className="font-heading text-2xl font-semibold">Special moves</h2>
          <Button variant="ghost" className="ml-auto" onClick={onClose}>
            Close
          </Button>
        </div>
        <ul className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(11rem,1fr))]">{children}</ul>
      </div>
    </dialog>
  );
}
