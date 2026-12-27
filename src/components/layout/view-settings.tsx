"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { outside, SIZES, useSize, type Size } from "@/lib/sizes";
import { useView, type Toggle, type View } from "@/lib/view";
import { Icon } from "@/three/ui/icon";

const GROUPS: [title: string, rows: [Toggle, string, string][]][] = [
  [
    "Names and labels",
    [
      ["signs", "Signs beside fields", "A name sign next to every field, readable from far away."],
      ["signPrice", "Price and rent on signs", "Adds the numbers to those signs."],
      ["signOwner", "Owner on signs", "Adds who owns it."],
      ["plates", "Name plates on fields", "The writing on the field itself."],
      ["bands", "Group colour bands", "The broad stripe showing which fields belong together."],
    ],
  ],
  [
    "Board",
    [
      ["flat", "Flat 2D board", "A plain map instead of the 3D world, fully playable."],
      ["bare", "Bare unowned fields", "Buildings appear once somebody owns the field."],
      ["decorations", "Things on the fields", "Ponds, stalls, carts and plants."],
      ["scenery", "Scenery around the board", "Trees, rocks and the lake."],
      ["hints", "Control hints", "The line about mouse and keys."],
    ],
  ],
  [
    "Players",
    [
      ["discs", "Colour disc under each player", "Shows who stands where."],
      ["activities", "Field animations", "What figures do while they stand on a field."],
    ],
  ],
  [
    "Events",
    [
      ["news", "Trade answers", "A card when your offer is accepted or refused."],
      ["money", "Payments", "Who pays whom and why, with flying coins."],
      ["actors", "Event characters", "Robber, guard, banker and raiders."],
      ["zoom", "Camera zoom on robberies", "Everyone's view flies to the scene."],
    ],
  ],
];

function Window({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  const [view, change] = useView();
  const [size, setSize] = useSize();
  return (
    <dialog
      ref={ref}
      aria-label="View settings"
      onClose={onClose}
      onPointerDown={(e) => outside(e) && onClose()}
      className="inspect m-auto max-h-[92vh] w-[min(56rem,96vw)] rounded-2xl border bg-card p-0 text-card-foreground shadow-2xl"
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-center gap-2">
          <h2 className="font-heading mr-auto text-2xl font-bold">View settings</h2>
          <Button
            variant="outline"
            onClick={() => {
              change(null);
              setSize(null);
            }}
          >
            Reset all
          </Button>
          <Button onClick={onClose}>Done</Button>
        </div>
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2">
            Interface size
            <Select label="Size" className="w-36" value={size} onChange={(v) => setSize(v as Size)} options={Object.entries(SIZES).map(([value, label]) => ({ value, label }))} />
          </label>
          <label className="flex items-center gap-2">
            Speed of moves
            <Select
              label="Speed of moves"
              className="w-32"
              value={view.speed}
              onChange={(v) => change({ speed: v as View["speed"] })}
              options={[
                { value: "slow", label: "Slow" },
                { value: "normal", label: "Normal" },
                { value: "fast", label: "Fast" },
              ]}
            />
          </label>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {GROUPS.map(([title, rows]) => (
            <fieldset key={title} className="flex flex-col gap-1 rounded-xl border p-3">
              <legend className="font-heading px-1 font-semibold">{title}</legend>
              {rows.map(([key, label, text]) => (
                <button
                  key={key}
                  type="button"
                  role="switch"
                  aria-checked={view[key]}
                  aria-label={label}
                  onClick={() => change({ [key]: !view[key] })}
                  className="flex cursor-pointer items-center gap-3 rounded-lg px-1.5 py-1 text-left hover:bg-muted"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{label}</span>
                    <span className="block text-xs text-muted-foreground">{text}</span>
                  </span>
                  <span className={`flex h-5 w-9 shrink-0 rounded-full p-0.5 transition ${view[key] ? "bg-primary" : "bg-muted-foreground/40"}`}>
                    <span className={`size-4 rounded-full bg-white shadow transition ${view[key] ? "translate-x-4" : ""}`} />
                  </span>
                </button>
              ))}
            </fieldset>
          ))}
        </div>
      </div>
    </dialog>
  );
}

/** The button in the top bar that opens everything about how the game looks. */
export function ViewSettings() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Icon name="star" size={20} />
        View
      </Button>
      {open && <Window onClose={() => setOpen(false)} />}
    </>
  );
}
