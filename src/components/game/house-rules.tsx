"use client";

import { outside } from "@/lib/sizes";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Rules } from "@/lib/presets";
import type { GameSetting } from "@/lib/types";
import { Icon } from "@/three/ui/icon";
import type { IconName } from "@/three/ui/icon-models";

const GROUPS: Record<string, { name: string; icon: IconName }> = {
  money: { name: "Money", icon: "coins" },
  dice: { name: "Dice", icon: "dice" },
  property: { name: "Property", icon: "house" },
  building: { name: "Building", icon: "hammer" },
  prison: { name: "Prison", icon: "lock" },
  loans: { name: "Loans", icon: "bank" },
  special: { name: "Specials", icon: "star" },
};

/** The first word that fits decides the picture of a rule. */
const PICTURES: [RegExp, IconName][] = [
  [/robber/, "lock"],
  [/attack/, "bin"],
  [/dice|roll/, "dice"],
  [/auction/, "gavel"],
  [/rent/, "key"],
  [/loan/, "bank"],
  [/build|even/, "hammer"],
  [/prison|bail/, "door"],
  [/turns/, "hourglass"],
  [/bonus/, "flag"],
  [/cash|price/, "coins"],
];
const picture = (key: string) => PICTURES.find(([word]) => word.test(key))?.[1] ?? "star";

/** Every rule of a new game as a card, one group at a time. */
export function HouseRules({
  settings,
  changed,
  onChange,
  onClose,
}: {
  settings: GameSetting[];
  changed: Rules;
  onChange: (next: Rules) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  const groups = [...new Set(settings.map((s) => s.group))];
  const [group, setGroup] = useState(groups[0]);

  const set = (setting: GameSetting, value: number | boolean | undefined) => {
    const next = { ...changed };
    if (value === undefined || value === setting.default) delete next[setting.key];
    else next[setting.key] = value;
    onChange(next);
  };

  return (
    <dialog
      ref={ref}
      aria-label="House rules"
      onClose={onClose}
      onPointerDown={(e) => outside(e) && onClose()}
      className="inspect m-auto w-[min(68rem,96vw)] overflow-hidden rounded-2xl border bg-card p-0 text-card-foreground shadow-2xl"
    >
      <div className="flex h-[min(40rem,90vh)] flex-col gap-3 p-5">
        <div className="flex items-center gap-3">
          <h2 className="font-heading text-2xl font-semibold">House rules</h2>
          <p className="text-sm text-muted-foreground">{Object.keys(changed).length} changed</p>
          <Button variant="ghost" size="sm" className="ml-auto" onClick={() => onChange({})}>
            Reset
          </Button>
          <Button onClick={onClose}>Done</Button>
        </div>
        <div role="tablist" className="flex flex-wrap gap-2">
          {groups.map((id) => {
            const count = settings.filter((s) => s.group === id && s.key in changed).length;
            return (
              <Button key={id} role="tab" aria-selected={group === id} variant={group === id ? "default" : "outline"} size="lg" onClick={() => setGroup(id)}>
                <Icon name={GROUPS[id]?.icon ?? "star"} size={30} />
                {GROUPS[id]?.name ?? id}
                {count > 0 && <span className="rounded-full bg-background px-1.5 text-xs text-foreground">{count}</span>}
              </Button>
            );
          })}
        </div>
        <div role="tabpanel" className="grid min-h-0 flex-1 content-start gap-2 overflow-y-auto p-1 sm:grid-cols-2 lg:grid-cols-3">
          {settings
            .filter((s) => s.group === group)
            .map((s, i) => {
              const value = changed[s.key] ?? s.default;
              const on = s.type === "boolean" ? Boolean(value) : s.key in changed;
              return (
                <label
                  key={s.key}
                  title={s.description}
                  className="rule flex items-center gap-3 rounded-xl border p-3"
                  data-on={on || undefined}
                  style={{ animationDelay: `${i * 30}ms` }}
                >
                  <Icon name={picture(s.key)} size={44} className={on ? "icon-float" : "opacity-60"} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{s.label}</span>
                    <span className="line-clamp-2 text-xs text-muted-foreground">{s.description}</span>
                  </span>
                  {s.type === "boolean" ? (
                    <input type="checkbox" role="switch" className="switch" checked={Boolean(value)} onChange={(e) => set(s, e.target.checked)} />
                  ) : (
                    <Input
                      type="number"
                      className="w-24 shrink-0"
                      min={s.min}
                      max={s.max}
                      placeholder={String(s.default)}
                      value={String(changed[s.key] ?? "")}
                      onChange={(e) => set(s, e.target.value === "" ? undefined : Number(e.target.value))}
                    />
                  )}
                </label>
              );
            })}
        </div>
      </div>
    </dialog>
  );
}
