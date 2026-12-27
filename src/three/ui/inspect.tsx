"use client";

import { outside } from "@/lib/sizes";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";

export type Fact = [label: string, value: React.ReactNode];

/** Brings a model to the front, next to what is known about it. */
export function Inspect({
  title,
  subtitle,
  color,
  facts,
  model,
  children,
  onClose,
}: {
  title: string;
  subtitle: string;
  color?: string;
  facts: Fact[];
  /** The 3D stage. */
  model: React.ReactNode;
  children?: React.ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onPointerDown={(e) => outside(e) && onClose()}
      className="inspect m-auto w-[min(62rem,94vw)] overflow-hidden rounded-2xl border bg-card p-0 text-card-foreground shadow-2xl"
    >
      <div className="grid max-h-[86vh] md:grid-cols-[1.4fr_1fr]">
        <div className="showcase-bg h-[42vh] md:h-[34rem]">{model}</div>
        <div className="flex min-h-0 flex-col gap-4 overflow-y-auto p-6">
          <div>
            {color && <span className="mb-2 block h-1.5 w-14 rounded-full" style={{ background: color }} />}
            <h2 className="font-heading text-2xl font-semibold">{title}</h2>
            <p className="text-sm text-muted-foreground capitalize">{subtitle}</p>
          </div>
          <dl className="grid grid-cols-[1fr_auto] gap-x-4 text-sm">
            {facts.map(([label, value]) => (
              <div key={label} className="col-span-2 grid grid-cols-subgrid border-b py-1.5">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-right font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          {children}
          <Button variant="outline" className="mt-auto" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </dialog>
  );
}
