"use client";

// The title deed of the field you clicked, framed in the style of the world.
import { remember } from "@/lib/sizes";
import { Button } from "@/components/ui/button";
import type { Damage, Field } from "@/lib/types";
import { Icon } from "@/three/ui/icon";
import type { IconName } from "@/three/ui/icon-models";

const KINDS: Record<string, { name: string; icon: IconName; color: string; text: string }> = {
  property: { name: "Property", icon: "house", color: "#3b6fd4", text: "" },
  tax: { name: "Tax", icon: "coins", color: "#a16207", text: "Whoever stops here pays the tax." },
  prison: { name: "Prison", icon: "lock", color: "#475569", text: "Just visiting, unless you were sent here." },
  go_to_prison: { name: "Go to prison", icon: "door", color: "#b91c1c", text: "Stop here and you go to prison." },
  plain: { name: "Free space", icon: "flag", color: "#0f766e", text: "Nothing happens here." },
};

export function FieldCard({
  field,
  start,
  houses,
  owner,
  damage,
  onBuild,
  blocked,
  busy,
  onClose,
}: {
  field: Field;
  start: boolean;
  houses: number;
  owner?: { name: string; color: string; you: boolean };
  damage?: Damage;
  /** Given while you may add a house here. */
  onBuild?: () => void;
  /** Why you may not, on a field of yours that takes houses. */
  blocked?: string;
  busy?: boolean;
  onClose: () => void;
}) {
  const kind = KINDS[field.type] ?? KINDS.plain;
  const p = field.props ?? {};
  const color = field.type === "property" ? field.color || kind.color : kind.color;
  const cut = (n: number) => Math.round((n * (100 - (damage?.percent ?? 0))) / 100);
  const money = (n: number) =>
    damage ? (
      <>
        <s className="text-red-500 decoration-2">{n}</s> <strong>{cut(n)}</strong>
      </>
    ) : (
      <strong>{n}</strong>
    );
  const rents = [p.rent, ...(p.house_rents ?? [])];

  return (
    <section
      ref={remember("deed")}
      aria-label="Field details"
      className="deed absolute bottom-2 left-2 z-20 flex max-h-[calc(100%-4rem)] w-64 max-w-[90%] min-w-48 resize-x flex-col overflow-y-auto text-sm animate-in fade-in slide-in-from-bottom-4"
    >
      <header className="flex items-center gap-2 px-3 py-2 text-white" style={{ background: color }}>
        <Icon name={start ? "flag" : kind.icon} size={46} className="icon-float" />
        <span className="min-w-0 [text-shadow:0_1px_3px_rgb(0_0_0/0.7)]">
          <span className="block text-[0.65rem] font-semibold tracking-[0.2em] uppercase">{start ? "Start" : kind.name}</span>
          <span className="font-heading block truncate text-lg leading-tight font-bold">{field.name || kind.name}</span>
        </span>
      </header>
      <div className="flex flex-col gap-1.5 p-3">
        {field.type === "property" ? (
          <>
            <p className="flex items-center gap-2">
              {owner ? (
                <>
                  <span className="size-3 rounded-full" style={{ background: owner.color }} />
                  Owned by <strong>{owner.you ? "you" : owner.name}</strong>
                </>
              ) : (
                <span className="text-muted-foreground">Nobody owns this yet</span>
              )}
            </p>
            {p.price !== undefined && (
              <p className="flex justify-between border-b pb-1.5 tabular-nums">
                <span>Price</span>
                <span>{money(p.price)}</span>
              </p>
            )}
            <table className="w-full tabular-nums">
              <caption className="sr-only">Rent by number of houses</caption>
              <tbody>
                {rents.map(
                  (rent, i) =>
                    rent !== undefined && (
                      <tr key={i} className={owner && i === houses ? "bg-primary/20 font-semibold" : ""} aria-current={(owner && i === houses) || undefined}>
                        <th scope="row" className="rounded-l px-1.5 py-0.5 text-left font-normal">
                          {i === 0 ? "Rent" : `${i} ${i === 1 ? "house" : "houses"}`}
                        </th>
                        <td className="rounded-r px-1.5 text-right">{money(rent)}</td>
                      </tr>
                    ),
                )}
              </tbody>
            </table>
            {p.house_cost !== undefined && <p className="border-t pt-1.5 text-xs text-muted-foreground">A house costs {p.house_cost}.</p>}
          </>
        ) : (
          <>
            {field.type === "tax" && p.amount !== undefined && <p className="text-center text-3xl font-bold tabular-nums">{p.amount}</p>}
            <p className="text-center text-muted-foreground">{start ? "Pass it and you collect your bonus." : kind.text}</p>
          </>
        )}
        {damage && <p className="text-xs text-red-500">Damaged by an attack: {damage.percent} % off.</p>}
        <p className="text-xs text-muted-foreground">Double-click the field to look closer.</p>
        {(onBuild || blocked) && (
          <>
            <Button className="shrink-0 bg-emerald-600 text-white hover:bg-emerald-700" disabled={busy || !onBuild} onClick={onBuild}>
              <Icon name="hammer" size={20} />
              Build a house{p.house_cost !== undefined && ` for ${p.house_cost}`}
            </Button>
            {!onBuild && <p className="text-xs text-amber-600">{blocked}</p>}
          </>
        )}
        <Button size="sm" variant="outline" onClick={onClose}>
          Close
        </Button>
      </div>
    </section>
  );
}
