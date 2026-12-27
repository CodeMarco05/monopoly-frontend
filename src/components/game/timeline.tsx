"use client";

// The whole game as a chart you can run through: drag along it, turn the mouse
// wheel over it or use the arrow keys.
import { useEffect, useRef, useState } from "react";
import { Select } from "@/components/ui/select";
import { DragHandle } from "@/components/ui/drag-handle";
import { useStored } from "@/lib/sizes";
import type { GameState, PlayerState } from "@/lib/types";
import { SEAT_COLORS } from "./board";
import { standingsOf } from "./ranking";

const METRICS: Record<string, string> = {
  score: "Score",
  cash: "Cash",
  lots: "Properties",
  houses: "Houses",
};

const title = (key: string) => (key.charAt(0).toUpperCase() + key.slice(1)).replaceAll("_", " ");

/** Moments worth a mark on the chart. */
const BIG: Record<string, string> = {
  attack: "Attack",
  lot_stolen: "Property stolen",
  house_destroyed: "House destroyed",
  robbery_failed: "Robbery failed",
  sent_to_prison: "Sent to prison",
  auction_won: "Auction won",
};

function value(state: GameState, id: string, metric: string) {
  if (metric === "score") return standingsOf(state).find((s) => s.player === id)?.score ?? 0;
  if (metric.startsWith("value:")) return standingsOf(state).find((s) => s.player === id)?.values[metric.slice(6)] ?? 0;
  if (metric.startsWith("stat:")) return state.state.players.find((p: PlayerState) => p.id === id)?.stats?.[metric.slice(5) as keyof NonNullable<PlayerState["stats"]>] ?? 0;
  const player = state.state.players.find((p: PlayerState) => p.id === id);
  if (metric === "cash") return player?.cash ?? 0;
  const lots = player?.lots ?? [];
  if (metric === "lots") return lots.length;
  return lots.reduce((sum, lot) => sum + (state.state.data?.houses?.[lot] ?? 0), 0);
}

export function Timeline({
  states,
  index,
  players,
  playerName,
  news,
  onPick,
}: {
  states: GameState[];
  index: number;
  players: { id: string }[];
  playerName: (id: string) => string;
  /** What happened in a move, in words. */
  news: (index: number) => string[];
  onPick: (index: number) => void;
}) {
  const [metric, setMetric] = useState("score");
  // Ranking categories and statistics depend on the game, so read them off it.
  const categories = [...new Set(states.flatMap((s) => standingsOf(s).flatMap((p) => Object.keys(p.values))))].filter((k) => !(k in METRICS));
  const counts = [...new Set(states.flatMap((s) => s.state.players.flatMap((p) => Object.keys(p.stats ?? {}))))];
  const choices: Record<string, string> = {
    ...METRICS,
    ...Object.fromEntries(categories.map((k) => [`value:${k}`, title(k)])),
    ...Object.fromEntries(counts.map((k) => [`stat:${k}`, title(k)])),
  };
  const [hover, setHover] = useState<number>();
  const [height, setHeight] = useStored("monopoly.timeline");
  const chart = useRef<HTMLDivElement>(null);
  const count = states.length;
  const last = Math.max(1, count - 1);
  const most = metric === "score" ? 100 : Math.max(1, ...states.flatMap((s) => players.map((p) => value(s, p.id, metric))));
  const x = (i: number) => (i / last) * 100;
  const y = (v: number) => 100 - (v / most) * 100;
  const clamp = (i: number) => Math.min(count - 1, Math.max(0, i));
  const at = (clientX: number) => {
    const box = chart.current!.getBoundingClientRect();
    return clamp(Math.round(((clientX - box.left) / box.width) * last));
  };

  // The wheel runs through the game. React cannot stop the page from scrolling
  // from an onWheel prop, so this one is added by hand.
  const latest = useRef({ index, onPick });
  useEffect(() => {
    latest.current = { index, onPick };
  });
  useEffect(() => {
    const node = chart.current;
    if (!node) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const by = Math.sign(e.deltaY || e.deltaX);
      latest.current.onPick(Math.min(count - 1, Math.max(0, latest.current.index + by)));
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [count]);

  const turns = states.flatMap((s, i) => (i === 0 || s.state.turn !== states[i - 1].state.turn ? [{ i, turn: s.state.turn }] : []));
  // Not more numbers than fit next to each other.
  const every = Math.max(1, Math.ceil(turns.length / 16));
  const marks = states.flatMap((s, i) => (s.state.log ?? []).filter((e) => BIG[e.type]).map((e) => ({ i, e })));
  const shown = hover ?? index;

  return (
    <figure className="shrink-0 rounded-lg border bg-card px-2 pb-1">
      <DragHandle
        axis="y"
        label="Height of the chart"
        size={() => chart.current!.offsetHeight}
        min={60}
        max={420}
        onResize={(n) => setHeight(n === null ? null : String(n))}
      />
      <figcaption className="mb-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <strong>{choices[metric]} over the game</strong>
        <Select
          label="Chart shows"
          className="h-7 w-44"
          value={metric}
          onChange={setMetric}
          options={Object.entries(choices).map(([value, label]) => ({ value, label }))}
        />
        {players.map((p, seat) => (
          <span key={p.id} className="flex items-center gap-1.5">
            <span className="h-0.5 w-4" style={{ background: SEAT_COLORS[seat % 8] }} />
            {playerName(p.id)} <strong className="tabular-nums">{value(states[shown], p.id, metric)}</strong>
          </span>
        ))}
        <span className="ml-auto text-xs text-muted-foreground">Drag or scroll on the chart</span>
      </figcaption>
      <div
        ref={chart}
        role="slider"
        aria-label="Move"
        aria-valuemin={1}
        aria-valuemax={count}
        aria-valuenow={index + 1}
        tabIndex={0}
        className="relative h-28 cursor-ew-resize touch-none outline-none select-none focus-visible:ring-2 focus-visible:ring-ring"
        style={height ? { height: `${height}px` } : undefined}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          onPick(at(e.clientX));
        }}
        onPointerMove={(e) => {
          setHover(at(e.clientX));
          if (e.buttons) onPick(at(e.clientX));
        }}
        onPointerLeave={() => setHover(undefined)}
        onKeyDown={(e) => {
          const to = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: count - 1, PageUp: index - 10, PageDown: index + 10 }[e.key];
          if (to === undefined) return;
          e.preventDefault();
          e.stopPropagation();
          onPick(clamp(to));
        }}
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="size-full overflow-visible" role="img" aria-label="Score of each player per move">
          {[0, 50, 100].map((v) => (
            <line key={v} x1={0} x2={100} y1={v} y2={v} stroke="var(--border)" vectorEffect="non-scaling-stroke" />
          ))}
          {turns.map((t) => (
            <line key={t.i} x1={x(t.i)} x2={x(t.i)} y1={0} y2={100} stroke="var(--border)" strokeDasharray="2 4" vectorEffect="non-scaling-stroke" />
          ))}
          {/* what is still to come is faded */}
          <rect x={x(index)} y={0} width={100 - x(index)} height={100} fill="var(--muted)" opacity={0.45} />
          {players.map((p, seat) => (
            <polyline
              key={p.id}
              points={states.map((s, i) => `${x(i)},${y(value(s, p.id, metric))}`).join(" ")}
              fill="none"
              stroke={SEAT_COLORS[seat % 8]}
              strokeWidth={2}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {hover !== undefined && <line x1={x(hover)} x2={x(hover)} y1={0} y2={100} stroke="var(--muted-foreground)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />}
          <line x1={x(index)} x2={x(index)} y1={0} y2={100} stroke="var(--foreground)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="pointer-events-none absolute top-0 left-0 text-[0.65rem] text-muted-foreground tabular-nums">{most}</span>
        {players.map((p, seat) => (
          <span
            key={p.id}
            className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card"
            style={{ left: `${x(shown)}%`, top: `${y(value(states[shown], p.id, metric))}%`, background: SEAT_COLORS[seat % 8] }}
          />
        ))}
        {marks.map(({ i, e }, n) => (
          <button
            key={n}
            type="button"
            tabIndex={-1}
            aria-label={`${BIG[e.type]} in move ${i + 1}`}
            title={`${BIG[e.type]}: ${playerName(e.player)}, move ${i + 1}`}
            onPointerDown={(event) => {
              event.stopPropagation();
              onPick(i);
            }}
            className="absolute -top-1 size-2.5 -translate-x-1/2 rotate-45 cursor-pointer border border-card"
            style={{ left: `${x(i)}%`, background: SEAT_COLORS[Math.max(0, players.findIndex((p) => p.id === e.player)) % 8] }}
          />
        ))}
        {hover !== undefined && (
          <div
            className="pointer-events-none absolute bottom-full z-10 mb-2 w-56 rounded-lg border bg-popover p-2 text-xs shadow-xl"
            style={{ left: `clamp(0px, calc(${x(hover)}% - 7rem), calc(100% - 14rem))` }}
          >
            <p className="font-semibold">
              Move {hover + 1} · turn {states[hover].state.turn}
            </p>
            {news(hover).slice(0, 3).map((line, n) => (
              <p key={n} className="text-muted-foreground">
                {line}
              </p>
            ))}
          </div>
        )}
      </div>
      <div className="relative h-4 text-[0.65rem] text-muted-foreground">
        {turns
          .filter((_, n) => n % every === 0)
          .map((t) => (
            <button key={t.i} type="button" onClick={() => onPick(t.i)} className="absolute cursor-pointer hover:text-foreground" style={{ left: `${x(t.i)}%` }}>
              {t.turn}
            </button>
          ))}
      </div>
    </figure>
  );
}
