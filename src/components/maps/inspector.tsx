"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  bounds,
  connect,
  fit,
  renameField,
  SHAPES,
  typeLabel,
  updateField,
  type Draft,
} from "@/lib/map-model";
import { cn } from "@/lib/utils";
import type { Connection, Field } from "@/lib/types";
import type { Selection } from "./canvas";

export const selectClass =
  "h-8 w-full rounded-lg border bg-background px-2 text-sm text-foreground disabled:opacity-50";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
      {label}
      {children}
    </label>
  );
}

/** Applies on blur or Enter, so half-typed values never reach the map. */
function TextInput({
  value,
  onCommit,
  className,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "value" | "onChange"> & {
  value: string;
  onCommit: (value: string) => void;
}) {
  const [text, setText] = useState<string>();
  return (
    <Input
      {...props}
      className={cn("text-foreground", className)}
      value={text ?? value}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => {
        if (text !== undefined && text !== value) onCommit(text);
        setText(undefined);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
    />
  );
}

/** Empty means "not set". */
export function NumberInput({
  value,
  onCommit,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "value" | "onChange"> & {
  value: number | undefined;
  onCommit: (value: number | undefined) => void;
}) {
  return (
    <TextInput
      type="number"
      {...props}
      value={value === undefined ? "" : String(value)}
      onCommit={(t) => {
        const n = Number(t);
        onCommit(t.trim() && Number.isFinite(n) ? n : undefined);
      }}
    />
  );
}

type Props = {
  draft: Draft;
  types: string[];
  readOnly: boolean;
  onCommit: (d: Draft) => void;
  onSelect: (s: Selection) => void;
};

function FieldForm({
  field,
  draft,
  types,
  readOnly,
  onCommit,
  onSelect,
  onDuplicate,
  onDelete,
}: Props & {
  field: Field;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const props = field.props ?? {};
  const box = bounds(field.shape);
  const rents = props.house_rents ?? [];
  const ways = draft.connections.filter((c) => c.from === field.id);
  const groups = [
    ...new Set(draft.fields.map((f) => f.props?.group).filter(Boolean)),
  ];

  const patch = (p: Partial<Field>) =>
    onCommit(updateField(draft, field.id, p));
  const setProp = (p: NonNullable<Field["props"]>) => {
    const next = Object.fromEntries(
      Object.entries({ ...props, ...p }).filter(([, v]) => v !== undefined),
    );
    patch({ props: Object.keys(next).length ? next : undefined });
  };
  const setType = (type: string) => {
    // The server has different props per type, so drop the old ones.
    const next =
      type === "property"
        ? { price: 100, rent: 10 }
        : type === "tax"
          ? { amount: 100 }
          : undefined;
    patch({ type, props: next });
  };
  const setBox = (b: Partial<typeof box>) => {
    const n = { ...box, ...b };
    if (n.w > 0 && n.h > 0) {
      patch({ shape: fit(field.shape, n.x, n.y, n.w, n.h) });
    }
  };
  const num = (key: "price" | "rent" | "house_cost" | "amount", label: string) => (
    <Row label={label}>
      <NumberInput
        disabled={readOnly}
        value={props[key]}
        onCommit={(v) => setProp({ [key]: v })}
      />
    </Row>
  );

  return (
    <fieldset disabled={readOnly} className="flex flex-col gap-3">
      <Row label="3D model (glTF URL)">
        <Input
          type="url"
          maxLength={2000}
          placeholder="Built-in model"
          value={field.model ?? ""}
          onChange={(e) => patch({ model: e.target.value || undefined })}
        />
      </Row>
      <Row label="Name">
        <TextInput
          key={field.id}
          value={field.name}
          onCommit={(name) => patch({ name })}
        />
      </Row>
      <Row label="ID (unique)">
        <TextInput
          value={field.id}
          onCommit={(t) => {
            const id = t.trim();
            if (!id || draft.fields.some((f) => f.id === id)) return;
            onCommit(renameField(draft, field.id, id));
            onSelect({ kind: "field", id });
          }}
        />
      </Row>
      <Row label="Type">
        <select
          className={selectClass}
          value={field.type}
          onChange={(e) => setType(e.target.value)}
        >
          {types.map((t) => (
            <option key={t} value={t}>
              {typeLabel(t)}
            </option>
          ))}
        </select>
      </Row>
      <Row label="Color">
        <input
          type="color"
          className="h-8 w-full"
          value={/^#[0-9a-f]{6}$/i.test(field.color ?? "") ? field.color : "#9ca3af"}
          onChange={(e) => patch({ color: e.target.value })}
        />
      </Row>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={readOnly || draft.start === field.id}
        onClick={() => onCommit({ ...draft, start: field.id })}
      >
        {draft.start === field.id ? "★ This is the start" : "Make this the start"}
      </Button>

      {field.type === "property" && (
        <>
          <div className="grid grid-cols-2 gap-2">
            {num("price", "Price")}
            {num("rent", "Rent")}
          </div>
          <Row label="Group">
            <TextInput
              list="groups"
              value={props.group ?? ""}
              onCommit={(t) => setProp({ group: t.trim() || undefined })}
            />
            <datalist id="groups">
              {groups.map((g) => (
                <option key={g} value={g} />
              ))}
            </datalist>
          </Row>
          {num("house_cost", "House cost")}
          <div className="flex flex-col gap-1 text-xs text-muted-foreground">
            Rent with houses
            {rents.map((rent, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="w-4">{i + 1}</span>
                <NumberInput
                  aria-label={`Rent with ${i + 1} houses`}
                  value={rent}
                  onCommit={(v) =>
                    setProp({ house_rents: rents.with(i, v ?? 0) })
                  }
                />
              </div>
            ))}
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setProp({
                    house_rents: [...rents, (rents.at(-1) ?? props.rent ?? 10) * 2],
                    // The server requires a cost as soon as there are houses.
                    house_cost: props.house_cost ?? 50,
                  })
                }
              >
                Add house
              </Button>
              {rents.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setProp({
                      house_rents:
                        rents.length > 1 ? rents.slice(0, -1) : undefined,
                    })
                  }
                >
                  Remove
                </Button>
              )}
            </div>
          </div>
        </>
      )}
      {field.type === "tax" && num("amount", "Amount")}

      <div className="flex flex-col gap-1 text-xs text-muted-foreground">
        Shape ({field.shape.length} corners)
        <div className="flex flex-wrap gap-1">
          {Object.entries(SHAPES).map(([label, shape]) => (
            <Button
              key={label}
              type="button"
              variant="outline"
              size="xs"
              onClick={() =>
                patch({
                  shape: fit(shape, box.x, box.y, box.w || 10, box.h || 10),
                })
              }
            >
              {label}
            </Button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {(
          [
            ["x", "X"],
            ["y", "Y"],
            ["w", "Width"],
            ["h", "Height"],
          ] as const
        ).map(([key, label]) => (
          <Row key={key} label={label}>
            <NumberInput
              value={box[key]}
              onCommit={(v) => v !== undefined && setBox({ [key]: v })}
            />
          </Row>
        ))}
      </div>

      <div className="flex flex-col gap-1 text-xs text-muted-foreground">
        Leads to
        {ways.map((c) => (
          <WayRow key={c.to} way={c} draft={draft} onCommit={onCommit} />
        ))}
        <select
          className={selectClass}
          aria-label="Add connection to"
          value=""
          onChange={(e) =>
            onCommit(connect(draft, field.id, e.target.value))
          }
        >
          <option value="">Add connection to…</option>
          {draft.fields
            .filter((f) => f.id !== field.id && !ways.some((c) => c.to === f.id))
            .map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.id})
              </option>
            ))}
        </select>
      </div>

      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onDuplicate}>
          Duplicate
        </Button>
        <Button type="button" variant="destructive" size="sm" onClick={onDelete}>
          Delete field
        </Button>
      </div>
    </fieldset>
  );
}

function WayRow({
  way,
  draft,
  onCommit,
}: {
  way: Connection;
  draft: Draft;
  onCommit: (d: Draft) => void;
}) {
  const same = (c: Connection) => c.from === way.from && c.to === way.to;
  const name = draft.fields.find((f) => f.id === way.to)?.name ?? way.to;
  return (
    <div className="flex items-center gap-1">
      <span className="min-w-0 flex-1 truncate text-foreground">{name}</span>
      <TextInput
        className="w-24"
        aria-label={`Direction to ${name}`}
        placeholder="direction"
        value={way.direction ?? ""}
        onCommit={(t) =>
          onCommit({
            ...draft,
            connections: draft.connections.map((c) =>
              same(c) ? { ...c, direction: t.trim() || undefined } : c,
            ),
          })
        }
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={`Remove connection to ${name}`}
        onClick={() =>
          onCommit({
            ...draft,
            connections: draft.connections.filter((c) => !same(c)),
          })
        }
      >
        ×
      </Button>
    </div>
  );
}

/** Editor for whatever is selected on the canvas. */
export function Inspector(
  props: Props & {
    selection: Selection;
    onDuplicate: () => void;
    onDelete: () => void;
  },
) {
  const { draft, selection, readOnly, onCommit, onSelect } = props;

  if (selection?.kind === "field") {
    const field = draft.fields.find((f) => f.id === selection.id);
    if (field) return <FieldForm key={field.id} {...props} field={field} />;
  }

  if (selection?.kind === "connection") {
    const way = draft.connections.find(
      (c) => c.from === selection.from && c.to === selection.to,
    );
    if (way) {
      const name = (id: string) =>
        draft.fields.find((f) => f.id === id)?.name ?? id;
      return (
        <fieldset disabled={readOnly} className="flex flex-col gap-3">
          <Label>Connection from {name(way.from)}</Label>
          <WayRow way={way} draft={draft} onCommit={onCommit} />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const rest = draft.connections.filter((c) => c !== way);
              onCommit(connect({ ...draft, connections: rest }, way.to, way.from));
              onSelect({ kind: "connection", from: way.to, to: way.from });
            }}
          >
            Reverse
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onCommit(connect(draft, way.to, way.from))}
          >
            Add the way back
          </Button>
        </fieldset>
      );
    }
  }

  return (
    <p className="text-sm text-muted-foreground">
      Select a field or connection to edit it. Drag the arrow next to a selected
      field onto another field to connect them.
    </p>
  );
}
