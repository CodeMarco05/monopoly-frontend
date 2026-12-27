"use client";

import { useEffect, useRef, useState } from "react";
import {
  bounds,
  center,
  connect,
  fieldSize,
  MAX_POINTS,
  MIN_POINTS,
  move,
  typeLabel,
  updateField,
  type Draft,
} from "@/lib/map-model";
import { BlockMenu } from "./block-menu";
import type { Point } from "@/lib/types";

export type Selection =
  | { kind: "field"; id: string }
  | { kind: "connection"; from: string; to: string }
  | null;

export type View = { x: number; y: number; w: number; h: number };

export function fitView(d: Draft): View {
  const size = fieldSize(d.fields);
  const b = bounds(d.fields.flatMap((f) => f.shape));
  const w = Math.max(b.w + size * 2, size * 10);
  const h = Math.max(b.h + size * 2, size * 7);
  return { x: b.x + b.w / 2 - w / 2, y: b.y + b.h / 2 - h / 2, w, h };
}

type Drag =
  | { kind: "pan"; start: Point; view: View }
  | { kind: "field"; id: string; start: Point; shape: Point[]; moved: boolean }
  | { kind: "point"; id: string; index: number; moved: boolean }
  | { kind: "link"; from: string };

type Props = {
  draft: Draft;
  selection: Selection;
  view: View;
  snap: boolean;
  readOnly: boolean;
  onSelect: (s: Selection) => void;
  onView: (v: View) => void;
  /** Remembers the current map for undo, before a drag changes it. */
  onCheckpoint: () => void;
  onChange: (d: Draft) => void;
  onCommit: (d: Draft) => void;
  onDropType: (type: string, at: Point) => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  types: string[];
  /** A new field at the end of an arrow. */
  onExtend: (type: string, at: Point, from: string) => void;
};

export const DRAG_TYPE = "application/x-field-type";

export function Canvas(props: Props) {
  const { draft, selection, view, snap, readOnly } = props;
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<Drag | null>(null);
  const [link, setLink] = useState<{ from: string; to: Point }>();
  const [offer, setOffer] = useState<{ from: string; at: Point; left: number; top: number }>();

  const size = fieldSize(draft.fields);
  const unit = size / 10;
  const step = size / 5;
  const snapped = (n: number) =>
    snap ? Math.round(n / step) * step : Math.round(n * 100) / 100;

  const toMap = (e: { clientX: number; clientY: number }): Point => {
    const matrix = svg.current!.getScreenCTM()!.inverse();
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix);
    return { x: p.x, y: p.y };
  };

  // React's onWheel is passive, so it cannot stop the page from scrolling.
  const latest = useRef(props);
  useEffect(() => {
    latest.current = props;
  });
  useEffect(() => {
    const el = svg.current!;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      setOffer(undefined);
      const { view: v, onView } = latest.current;
      const matrix = el.getScreenCTM()!.inverse();
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix);
      const k = Math.exp(e.deltaY * 0.0015);
      onView({
        x: p.x - (p.x - v.x) * k,
        y: p.y - (p.y - v.y) * k,
        w: v.w * k,
        h: v.h * k,
      });
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);

  /** Opens the menu for a new field at `at`, or connects what is already there. */
  function propose(from: string, at: Point) {
    const spot = { x: snapped(at.x - size / 2) + size / 2, y: snapped(at.y - size / 2) + size / 2 };
    const screen = new DOMPoint(spot.x, spot.y).matrixTransform(svg.current!.getScreenCTM()!);
    const box = svg.current!.getBoundingClientRect();
    setOffer({ from, at: spot, left: screen.x - box.left + 12, top: screen.y - box.top - 20 });
  }

  function start(e: React.PointerEvent, next: Drag) {
    e.stopPropagation();
    setOffer(undefined);
    if (e.button !== 0) return;
    drag.current = next;
    svg.current!.setPointerCapture(e.pointerId);
    svg.current!.focus({ preventScroll: true });
  }

  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current;
    if (!d) return;
    if (d.kind === "pan") {
      // Screen distance, because the view moves under the pointer.
      const scale = svg.current!.getScreenCTM()!.a;
      props.onView({
        ...d.view,
        x: d.view.x - (e.clientX - d.start.x) / scale,
        y: d.view.y - (e.clientY - d.start.y) / scale,
      });
      return;
    }
    const p = toMap(e);
    if (d.kind === "link") return setLink({ from: d.from, to: p });

    let next: Draft;
    if (d.kind === "field") {
      // Snap the box corner, so fields line up whatever their shape is.
      const b = bounds(d.shape);
      const dx = snapped(b.x + p.x - d.start.x) - b.x;
      const dy = snapped(b.y + p.y - d.start.y) - b.y;
      if (!d.moved && !dx && !dy) return;
      next = updateField(draft, d.id, { shape: move(d.shape, dx, dy) });
    } else {
      const field = draft.fields.find((f) => f.id === d.id);
      if (!field) return;
      const shape = field.shape.map((q, i) =>
        i === d.index ? { x: snapped(p.x), y: snapped(p.y) } : q,
      );
      next = updateField(draft, d.id, { shape });
    }
    if (!d.moved) {
      d.moved = true;
      props.onCheckpoint();
    }
    props.onChange(next);
  }

  function onPointerUp(e: React.PointerEvent) {
    const d = drag.current;
    drag.current = null;
    if (d?.kind !== "link") return;
    setLink(undefined);
    const to = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest("[data-field]")
      ?.getAttribute("data-field");
    if (to) {
      if (to !== d.from) props.onCommit(connect(draft, d.from, to));
      return;
    }
    if (e.type === "pointercancel") return;
    const source = draft.fields.find((f) => f.id === d.from);
    if (!source) return;
    const from = center(source.shape);
    const p = toMap(e);
    // A click on the handle without dragging proposes the space to the right.
    const near = Math.hypot(p.x - from.x, p.y - from.y) < size * 1.1;
    propose(d.from, near ? { x: from.x + size * 1.4, y: from.y } : p);
  }

  const centers = new Map(draft.fields.map((f) => [f.id, center(f.shape)]));
  const selected =
    selection?.kind === "field"
      ? draft.fields.find((f) => f.id === selection.id)
      : undefined;
  const linkFrom = link && centers.get(link.from);

  const free = (p: Point) =>
    !draft.fields.some((f) => {
      const c = center(f.shape);
      return Math.hypot(c.x - p.x, c.y - p.y) < size * 0.8;
    });
  const ghost = offer?.at ?? (link && free(link.to) ? link.to : undefined);

  return (
    <div className="relative min-h-[24rem]">
    <svg
      ref={svg}
      tabIndex={0}
      role="application"
      aria-label="Map canvas"
      viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
      className="absolute inset-0 size-full touch-none select-none rounded-lg border bg-card outline-none focus-visible:ring-2 focus-visible:ring-ring"
      onKeyDown={props.onKeyDown}
      onPointerDown={(e) => {
        setOffer(undefined);
        props.onSelect(null);
        start(e, {
          kind: "pan",
          start: { x: e.clientX, y: e.clientY },
          view,
        });
      }}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDragOver={(e) => {
        if (!readOnly && e.dataTransfer.types.includes(DRAG_TYPE)) {
          e.preventDefault();
        }
      }}
      onDrop={(e) => {
        const type = e.dataTransfer.getData(DRAG_TYPE);
        if (readOnly || !type) return;
        e.preventDefault();
        const p = toMap(e);
        props.onDropType(type, {
          x: snapped(p.x - size / 2) + size / 2,
          y: snapped(p.y - size / 2) + size / 2,
        });
      }}
    >
      <defs>
        <pattern
          id="grid"
          width={step}
          height={step}
          patternUnits="userSpaceOnUse"
        >
          <circle r={unit * 0.15} fill="currentColor" opacity={0.25} />
        </pattern>
        <marker
          id="head"
          viewBox="0 0 10 10"
          refX="5"
          refY="5"
          markerWidth="4"
          markerHeight="4"
          orient="auto"
        >
          <path d="M0 0 10 5 0 10z" fill="context-stroke" />
        </marker>
      </defs>
      <rect
        x={view.x - view.w * 2}
        y={view.y - view.h * 2}
        width={view.w * 5}
        height={view.h * 5}
        fill="url(#grid)"
      />

      {draft.fields.map((f) => {
        const c = centers.get(f.id)!;
        const active = selected?.id === f.id;
        const fit = Math.max(4, Math.floor(bounds(f.shape).w / (unit * 0.8)));
        return (
          <g
            key={f.id}
            data-field={f.id}
            className={readOnly ? "cursor-pointer" : "cursor-move"}
            onPointerDown={(e) => {
              props.onSelect({ kind: "field", id: f.id });
              start(
                e,
                readOnly
                  ? {
                      kind: "pan",
                      start: { x: e.clientX, y: e.clientY },
                      view,
                    }
                  : {
                      kind: "field",
                      id: f.id,
                      start: toMap(e),
                      shape: f.shape,
                      moved: false,
                    },
              );
            }}
          >
            <title>{`${f.name} (${f.id})`}</title>
            <polygon
              points={f.shape.map((p) => `${p.x},${p.y}`).join(" ")}
              fill={f.color || "#9ca3af"}
              fillOpacity={active ? 0.75 : 0.55}
              stroke={active ? "var(--ring)" : "currentColor"}
              strokeWidth={unit * (active ? 0.6 : 0.15)}
            />
            <text
              x={c.x}
              y={c.y - unit * 0.5}
              textAnchor="middle"
              fontSize={unit * 1.5}
              fill="currentColor"
            >
              {f.name.length > fit ? `${f.name.slice(0, fit - 1)}…` : f.name}
            </text>
            <text x={c.x} y={c.y + unit} textAnchor="middle" fontSize={unit * 1.1} fill="currentColor" opacity={0.7}>
              {typeLabel(f.type)}
              {typeof f.props?.price === "number" && ` · ${f.props.price}`}
            </text>
            {f.id === draft.start && (
              <text
                x={c.x}
                y={c.y + unit * 2.8}
                textAnchor="middle"
                fontSize={unit * 1.3}
                fill="currentColor"
              >
                ★ start
              </text>
            )}
          </g>
        );
      })}

      {draft.connections.map((conn) => {
        const a = centers.get(conn.from);
        const b = centers.get(conn.to);
        if (!a || !b) return null;
        // Shifted to one side, so both directions of a pair stay visible.
        const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const ox = (-(b.y - a.y) / length) * unit * 0.7;
        const oy = ((b.x - a.x) / length) * unit * 0.7;
        const at = (t: number) =>
          `${a.x + (b.x - a.x) * t + ox},${a.y + (b.y - a.y) * t + oy}`;
        const points = `${at(0.3)} ${at(0.55)} ${at(0.7)}`;
        const active =
          selection?.kind === "connection" &&
          selection.from === conn.from &&
          selection.to === conn.to;
        return (
          <g
            key={`${conn.from}>${conn.to}`}
            className="cursor-pointer"
            onPointerDown={(e) => {
              e.stopPropagation();
              props.onSelect({
                kind: "connection",
                from: conn.from,
                to: conn.to,
              });
              svg.current!.focus({ preventScroll: true });
            }}
          >
            <polyline
              points={points}
              fill="none"
              stroke="transparent"
              strokeWidth={unit * 1.4}
            />
            <polyline
              points={points}
              fill="none"
              stroke={active ? "var(--destructive)" : "currentColor"}
              strokeOpacity={active ? 1 : 0.6}
              strokeWidth={unit * (active ? 0.5 : 0.25)}
              markerMid="url(#head)"
            />
            {conn.direction && (
              <text
                x={a.x + (b.x - a.x) * 0.42 + ox * 2}
                y={a.y + (b.y - a.y) * 0.42 + oy * 2}
                textAnchor="middle"
                fontSize={unit}
                fill="currentColor"
              >
                {conn.direction}
              </text>
            )}
          </g>
        );
      })}

      {link && linkFrom && (
        <line
          x1={linkFrom.x}
          y1={linkFrom.y}
          x2={link.to.x}
          y2={link.to.y}
          stroke="var(--ring)"
          strokeWidth={unit * 0.4}
          strokeDasharray={unit}
          pointerEvents="none"
        />
      )}

      {ghost && (
        <g pointerEvents="none" opacity={0.8}>
          {offer && centers.get(offer.from) && (
            <line
              x1={centers.get(offer.from)!.x}
              y1={centers.get(offer.from)!.y}
              x2={ghost.x}
              y2={ghost.y}
              stroke="var(--ring)"
              strokeWidth={unit * 0.4}
              strokeDasharray={unit}
            />
          )}
          <rect
            x={ghost.x - size / 2}
            y={ghost.y - size / 2}
            width={size}
            height={size}
            rx={unit}
            fill="var(--primary)"
            fillOpacity={0.15}
            stroke="var(--ring)"
            strokeWidth={unit * 0.3}
            strokeDasharray={unit}
          />
          <text x={ghost.x} y={ghost.y + unit * 1.2} textAnchor="middle" fontSize={unit * 3.5} fill="currentColor">
            +
          </text>
        </g>
      )}

      {selected && !readOnly && !link && !offer && (
        <g>
          {([[0, -1], [1, 0], [0, 1], [-1, 0]] as const).map(([dx, dy]) => {
            const b = bounds(selected.shape);
            const c = center(selected.shape);
            const next = { x: c.x + dx * size * 1.4, y: c.y + dy * size * 1.4 };
            if (!free(next)) return null;
            const x = c.x + dx * (b.w / 2 + unit * 2.2);
            const y = c.y + dy * (b.h / 2 + unit * 2.2);
            return (
              <g
                key={`${dx},${dy}`}
                role="button"
                aria-label={`Extend ${dy < 0 ? "up" : dy > 0 ? "down" : dx < 0 ? "left" : "right"}`}
                className="cursor-pointer opacity-80 hover:opacity-100"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  propose(selected.id, next);
                }}
              >
                <circle cx={x} cy={y} r={unit * 1.2} fill="var(--card)" stroke="var(--ring)" strokeWidth={unit * 0.25} />
                <path
                  d={`M${x - unit * 0.6} ${y}h${unit * 1.2}M${x} ${y - unit * 0.6}v${unit * 1.2}`}
                  stroke="var(--ring)"
                  strokeWidth={unit * 0.3}
                />
              </g>
            );
          })}
          {selected.shape.map((p, i) => {
            const q = selected.shape[(i + 1) % selected.shape.length];
            const mid = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
            return (
              selected.shape.length < MAX_POINTS && (
                <circle
                  key={`mid${i}`}
                  cx={mid.x}
                  cy={mid.y}
                  r={unit * 0.45}
                  className="cursor-copy"
                  fill="var(--background)"
                  stroke="var(--ring)"
                  strokeWidth={unit * 0.15}
                  onPointerDown={(e) => {
                    props.onCommit(
                      updateField(draft, selected.id, {
                        shape: selected.shape.toSpliced(i + 1, 0, mid),
                      }),
                    );
                    start(e, {
                      kind: "point",
                      id: selected.id,
                      index: i + 1,
                      moved: true,
                    });
                  }}
                >
                  <title>Add a corner</title>
                </circle>
              )
            );
          })}
          {selected.shape.map((p, i) => (
            <circle
              key={i}
              cx={p.x}
              cy={p.y}
              r={unit * 0.7}
              className="cursor-grab"
              fill="var(--ring)"
              onPointerDown={(e) =>
                start(e, {
                  kind: "point",
                  id: selected.id,
                  index: i,
                  moved: false,
                })
              }
              onDoubleClick={() => {
                if (selected.shape.length > MIN_POINTS) {
                  props.onCommit(
                    updateField(draft, selected.id, {
                      shape: selected.shape.toSpliced(i, 1),
                    }),
                  );
                }
              }}
            >
              <title>Drag to reshape, double click to remove</title>
            </circle>
          ))}
          {(() => {
            const b = bounds(selected.shape);
            const x = b.x + b.w + unit * 2.2;
            const y = b.y - unit * 1.8;
            return (
              <g
                className="cursor-crosshair"
                data-handle="link"
                onPointerDown={(e) => {
                  setLink({ from: selected.id, to: toMap(e) });
                  start(e, { kind: "link", from: selected.id });
                }}
              >
                <title>Draw an arrow to a field, or into free space for a new one</title>
                <circle cx={x} cy={y} r={unit * 1.3} fill="var(--primary)" />
                <text
                  x={x}
                  y={y + unit * 0.55}
                  textAnchor="middle"
                  fontSize={unit * 1.7}
                  fill="var(--primary-foreground)"
                >
                  →
                </text>
              </g>
            );
          })()}
        </g>
      )}
    </svg>
    {offer && (
      <BlockMenu
        types={props.types}
        left={offer.left}
        top={offer.top}
        onClose={() => setOffer(undefined)}
        onPick={(type) => {
          setOffer(undefined);
          props.onExtend(type, offer.at, offer.from);
          svg.current!.focus({ preventScroll: true });
        }}
      />
    )}
    {!readOnly && (
      <p className="pointer-events-none absolute inset-x-2 bottom-2 rounded-lg bg-popover/90 px-3 py-1 text-center text-xs text-muted-foreground">
        {selected
          ? "Press a + or draw the arrow into free space to add the next block. Arrow keys move it."
          : "Click a block to build on from it. Scroll to zoom, drag the background to move."}
      </p>
    )}
    </div>
  );
}
