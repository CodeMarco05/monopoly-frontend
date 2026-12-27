"use client";

import { selectClass } from "@/components/maps/inspector";
import { PieceDialog } from "@/three/avatar/piece-card";
import { Icon } from "@/three/ui/icon";
import { usePlayback } from "@/hooks/use-playback";
import { useQueue } from "@/hooks/use-queue";
import { TokenIcon } from "@/three/ui/icon";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ErrorText } from "@/components/layout/error-text";
import { Board3D, hasWebGL } from "@/three/board/board-3d";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useApi } from "@/hooks/use-api";
import { api, ApiError } from "@/lib/api";
import type {
  GamePlayer,
  GameState,
  MapDefinition,
  Option,
  Options,
} from "@/lib/types";
import { Board, SEAT_COLORS } from "./board";
import { FieldCard } from "./field-card";
import { ActionLog, Announcement } from "./happenings";
import { Move, type Target } from "./moves";
import { LOAN_MOVES, LoanPanel } from "./loans";
import { Ranking, standingsOf } from "./ranking";
import { ROUTE_MOVES, Routes } from "./routes";
import { SPECIAL_MOVES, Specials } from "./specials";
import { TRADE_MOVES, TradePanel } from "./trade";

function statusText({ name, data }: { name: string; data?: unknown }) {
  const d = (data ?? {}) as { turns_left?: number; kind?: string };
  if (name === "prison") return `prison${d.turns_left ? ` · ${d.turns_left} turns left` : ""}`;
  if (name === "special_dice") return `${d.kind} dice`;
  return name.replaceAll("_", " ");
}

const TABS = ["Players", "Bank", "Trade", "Ranking"] as const;

/** Board, players and your moves of a started game. */
export function Play({
  gameId,
  running,
  meId,
  members,
  state: latest,
  options,
  applyState,
  applyOptions,
}: {
  gameId: string;
  running: boolean;
  meId: string;
  members: GamePlayer[];
  state?: GameState;
  options?: Options;
  applyState: (s: GameState) => void;
  applyOptions: (o: Options) => void;
}) {
  const board = useApi<MapDefinition>(`/games/${gameId}/board`);
  const [busy, setBusy] = useState(false);
  const [flat, setFlat] = useState(() => !hasWebGL());
  const [selected, setSelected] = useState<string>();
  const [aiming, setAiming] = useState<Target & { version: number }>();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Players");
  const [choosing, setChoosing] = useState(false);
  const { shown: state, behind, next } = useQueue(latest);
  // Bots move faster than a turn can be watched: hurry when behind.
  const playback = usePlayback(state, behind > 1);
  useEffect(() => {
    if (playback.playing || !behind) return;
    const timer = setTimeout(next, 250);
    return () => clearTimeout(timer);
  }, [playback.playing, behind, next]);
  if (!board.data || !state) {
    return board.error ? (
      <ErrorText error={board.error} />
    ) : (
      <p className="text-sm text-muted-foreground">Loading board…</p>
    );
  }

  const { current, turn, last_roll, phases } = state.state;
  // While a move is being shown, players stand where they were at that point.
  const players = playback.players;
  const fieldName = (id: string) =>
    board.data?.fields?.find((f) => f.id === id)?.name ?? id;
  const playerName = (id: unknown) =>
    members.find((m) => m.id === id)?.display_name ?? "nobody";
  const phase = phases?.at(-1);
  // Options of an older version would be rejected, so hide them.
  const moves =
    running && options?.version === state.version
      ? (options.options ?? [])
      : [];

  const lot = typeof phase?.data?.lot === "string" ? phase.data.lot : undefined;
  // Trading and loans work at any time and have their own panels.
  const turnMoves = moves.filter((m) => !TRADE_MOVES.includes(m.name) && !LOAN_MOVES.includes(m.name));
  const targets = moves.flatMap((m) =>
    m.name === "build"
      ? (m.choices as string[])
      : m.name === "choose_direction"
        ? (m.choices as { to: string }[]).map((w) => w.to)
        : [],
  );
  const info = board.data.fields?.find((f) => f.id === selected);
  const houses = state.state.data?.houses;
  const loans = state.state.data?.loans?.open ?? [];
  const debt = (id: string) =>
    loans.filter((l) => l.player === id).reduce((sum, l) => sum + l.payments.reduce((a, b) => a + b, 0), 0);
  // Given up as soon as the game moves on.
  const target = aiming?.version === state.version && !playback.playing ? aiming : undefined;
  const pick = (lot: string) => {
    if (!target) return;
    setAiming(undefined);
    act(target.action, target.params(lot));
  };
  const atRisk = players.filter((p) => p.id !== meId).flatMap((p) => p.lots ?? []);
  const move = (option: Option) => (
    <Move
      key={option.name}
      option={option}
      disabled={busy || playback.playing}
      fieldName={fieldName}
      onAct={act}
      prices={prices}
      onTarget={(t) => setAiming({ ...t, version: state!.version })}
    />
  );
  const ownerOf = (id: string) => {
    const seat = players.findIndex((p) => p.lots?.includes(id));
    if (seat < 0) return;
    return { name: playerName(players[seat].id), color: SEAT_COLORS[seat % 8], you: players[seat].id === meId };
  };
  const mainMoves = turnMoves.filter((m) => !SPECIAL_MOVES.includes(m.name) && !ROUTE_MOVES.includes(m.name));
  const hasCrossings = (board.data.connections ?? []).some(
    (c, i, all) => all.findIndex((o) => o.from === c.from) !== i,
  );
  const canBorrow = moves.some((m) => m.name === "take_loan");
  const mine = players.findIndex((p) => p.id === meId);
  const damage = state.state.data?.damage;
  const names = {
    player: playerName,
    field: fieldName,
    color: (id: string) => SEAT_COLORS[Math.max(0, players.findIndex((p) => p.id === id)) % 8],
  };
  const prices = {
    pay_bail: Number(board.data.settings?.bail ?? 50),
    buy: phase?.name === "offer" ? Number(phase.data?.price) : undefined,
  };

  async function act(action: string, params?: unknown, version = state!.version) {
    setBusy(true);
    try {
      applyState(
        await api<GameState>(`/games/${gameId}/actions`, {
          method: "POST",
          body: { base_version: version, action, params },
        }),
      );
    } catch (e) {
      // Bots move while you trade, so the version is often a move behind.
      // Offer ids and offers stay valid, so send it once more on the new one.
      if (TRADE_MOVES.includes(action) && (e as ApiError).status === 409) {
        try {
          const fresh = await api<GameState>(`/games/${gameId}/state`);
          applyState(await api<GameState>(`/games/${gameId}/actions`, { method: "POST", body: { base_version: fresh.version, action, params } }));
        } catch (again) {
          toast.error((again as ApiError).message);
        }
      } else toast.error((e as ApiError).message);
    }
    // The stream also sends these, but may be reconnecting.
    try {
      applyState(await api<GameState>(`/games/${gameId}/state`));
      applyOptions(await api<Options>(`/games/${gameId}/options`));
    } catch {
      // The game may be over; the stream reports that.
    }
    setBusy(false);
  }

  return (
    <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[minmax(0,1fr)_21rem] lg:grid-rows-[minmax(0,1fr)]">
      <div className="relative min-h-[24rem] min-w-0">
          {hasWebGL() && (
            <div className="absolute top-2 right-2 z-10 flex gap-1">
              {mine >= 0 && (
                <Button size="sm" variant="secondary" onClick={() => setChoosing(true)}>
                  <Icon name="person" size={20} />
                  My figure
                </Button>
              )}
              <Button size="sm" variant="secondary" onClick={() => setFlat(!flat)}>
                {flat ? "Show 3D" : "Show 2D"}
              </Button>
            </div>
          )}
          {flat ? (
            <div className="grid h-full place-items-center overflow-hidden [&_svg]:max-h-full">
              <Board definition={board.data} players={players} houses={houses} />
            </div>
          ) : (
            <Board3D
              className="h-full"
              definition={board.data}
              players={players}
              playerNames={players.map((p) => playerName(p.id))}
              colors={SEAT_COLORS}
              current={running ? (playback.mover ?? current) : undefined}
              houses={houses}
              damage={damage}
              gameId={gameId}
              mine={mine}
              picking={target && { lots: target.lots, radius: target.radius, percent: target.percent, onPick: pick }}
              forSale={phase?.name === "offer" ? lot : undefined}
              auction={phase?.name === "auction" ? lot : undefined}
              targets={targets}
              roll={playback.roll}
              event={playback.entry}
              selected={selected}
              onSelect={setSelected}
            />
          )}
          {!target && (mainMoves.length > 0 || turnMoves.some((m) => ROUTE_MOVES.includes(m.name))) && (
            <div aria-label="Your moves" role="group" className="pointer-events-none absolute inset-x-0 bottom-10 z-10 flex justify-center px-2">
              <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl border bg-popover/95 p-2 shadow-2xl [&>button]:h-11 [&>button]:px-6 [&>button]:text-base">
                {mainMoves.map(move)}
                <Routes
                  options={turnMoves}
                  connections={board.data.connections ?? []}
                  routes={state.state.data?.routes?.[meId] ?? {}}
                  disabled={busy || playback.playing}
                  fieldName={fieldName}
                  onAct={act}
                  onTarget={(t) => setAiming({ ...t, version: state.version })}
                />
              </div>
            </div>
          )}
          {target && (
            <div className="absolute inset-x-0 bottom-1.5 z-30 flex justify-center px-2" onKeyDown={(e) => e.key === "Escape" && setAiming(undefined)}>
              <div className="flex max-w-full items-center gap-3 rounded-2xl border bg-popover px-3 py-1 text-sm shadow-lg">
                <strong className="min-w-0 truncate" title={target.title}>{target.title}</strong>
                <select aria-label="Target field" className={`${selectClass} w-44! shrink-0`} value="" onChange={(e) => e.target.value && pick(e.target.value)}>
                  <option value="">Click a target, or choose…</option>
                  {target.lots.map((id) => (
                    <option key={id} value={id}>
                      {target.label?.(id) ?? fieldName(id)}
                    </option>
                  ))}
                </select>
                <Button size="sm" variant="ghost" autoFocus onClick={() => setAiming(undefined)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
          <Announcement
            current={playback.entry}
            playing={playback.playing}
            names={names}
          />
          {info && (
            <FieldCard
              field={info}
              start={info.id === board.data.start}
              houses={houses?.[info.id] ?? 0}
              owner={ownerOf(info.id)}
              damage={damage?.[info.id]}
              onClose={() => setSelected(undefined)}
            />
          )}
      </div>

      {choosing && <PieceDialog seat={mine} color={SEAT_COLORS[mine % 8]} onClose={() => setChoosing(false)} />}

      <aside className="flex min-h-0 flex-col gap-2">
        <Card size="sm" className="max-h-[40%] shrink-0 overflow-y-auto">
          <CardHeader>
            <p className="text-sm text-muted-foreground">Turn {turn}</p>
            <CardTitle className="text-xl">
              {!running
                ? "Game over"
                : players[current]?.id === meId
                  ? "Your turn"
                  : `${playerName(players[current]?.id)} is playing`}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 empty:hidden">
            {!!last_roll?.length && (
              <div className="flex items-center gap-2" aria-label={`Rolled ${last_roll.join(" and ")}`}>
                {last_roll.map((value, i) => (
                  <span key={i} className="grid size-8 place-items-center rounded-lg border bg-background text-lg font-bold">
                    {value}
                  </span>
                ))}
                <span className="ml-1 text-sm text-muted-foreground">
                  = {last_roll.reduce((a, b) => a + b, 0)}
                </span>
              </div>
            )}
            {phase?.name === "offer" && (
              <p className="rounded-lg bg-muted p-3 text-sm">
                <strong>{fieldName(String(phase.data?.lot))}</strong> is for sale for{" "}
                {String(phase.data?.price)}.
              </p>
            )}
            {phase?.name === "auction" && (
              <p className="rounded-lg bg-muted p-3 text-sm">
                Auction for <strong>{fieldName(String(phase.data?.lot))}</strong>: highest bid{" "}
                {String(phase.data?.high_bid)} by {playerName(phase.data?.high_bidder)}.
              </p>
            )}
            {phase?.name === "move" && (
              <p className="rounded-lg bg-muted p-3 text-sm">
                {String(phase.data?.steps_left)} steps left. Choose a way.
              </p>
            )}
            <div className="flex flex-col gap-2 [&>button]:h-9 [&>button]:w-full [&>button]:shrink-0">
              {running && state.state.rolled && players[current]?.id === meId && hasCrossings && (
                <p className="text-xs text-muted-foreground">Your way at crossings can only be changed before you roll.</p>
              )}
              <Specials
                options={turnMoves}
                disabled={busy || playback.playing}
                atRisk={atRisk}
                cooldowns={(running && players.find((p) => p.id === meId)?.cooldowns) || {}}
                settings={board.data.settings ?? {}}
                onAct={act}
                onTarget={(t) => setAiming({ ...t, version: state.version })}
              />
              {canBorrow && (
                <Button variant="outline" onClick={() => setTab("Bank")}>
                  <Icon name="bank" size={22} />
                  Go to the bank
                </Button>
              )}
              {!turnMoves.length && (
                <p className="text-sm text-muted-foreground">
                  {running ? "Waiting for the others…" : "No more moves."}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <div role="tablist" className="flex shrink-0 gap-1">
          {TABS.map((t) => (
            <Button key={t} role="tab" size="sm" aria-selected={tab === t} variant={tab === t ? "default" : "outline"} className="flex-1" onClick={() => setTab(t)}>
              {t}
              {t === "Bank" && debt(meId) > 0 && <Badge variant="destructive">{debt(meId)}</Badge>}
              {t === "Trade" && !!(state.state.data?.trades?.open ?? []).length && <Badge variant="secondary">{(state.state.data?.trades?.open ?? []).length}</Badge>}
            </Button>
          ))}
        </div>
        <div role="tabpanel" className="min-h-0 flex-1 overflow-y-auto">
          {tab === "Players" && (
            <ul className="flex flex-col gap-1.5">
              {players.map((p, i) => {
                const lots = p.lots ?? [];
                const built = lots.reduce((sum, id) => sum + (houses?.[id] ?? 0), 0);
                const rank = standingsOf(state).find((r) => r.player === p.id)?.rank;
                const stats = Object.entries(p.stats ?? {});
                return (
                  <li
                    key={p.id}
                    className="rounded-lg border-2 bg-card px-2 py-1 text-xs"
                    style={{ borderColor: i === current ? SEAT_COLORS[i % 8] : "var(--border)" }}
                    aria-current={i === current || undefined}
                  >
                    <div className="flex items-center gap-1.5">
                      {p.id === meId ? (
                        <button type="button" aria-label="Change figure" title="Change figure" onClick={() => setChoosing(true)}>
                          <TokenIcon seat={i} color={SEAT_COLORS[i % 8]} size={26} />
                        </button>
                      ) : (
                        <TokenIcon seat={i} color={SEAT_COLORS[i % 8]} size={26} />
                      )}
                      <span className="truncate text-sm font-medium">
                        {playerName(p.id)}
                        {p.id === meId && " (you)"}
                      </span>
                      {p.statuses?.map((s) => (
                        <Badge key={s.name} variant="secondary">
                          {statusText(s)}
                        </Badge>
                      ))}
                      <span className="ml-auto text-sm font-bold tabular-nums">{p.cash}</span>
                    </div>
                    <p className="flex flex-wrap items-center gap-x-2 text-muted-foreground" title={stats.map(([k, v]) => `${k.replaceAll("_", " ")}: ${v}`).join("\n")}>
                      {rank !== undefined && <span>#{rank}</span>}
                      <span className="truncate">{fieldName(p.position)}</span>
                      <span>
                        {lots.length} {lots.length === 1 ? "property" : "properties"}
                      </span>
                      {built > 0 && (
                        <span>
                          {built} {built === 1 ? "house" : "houses"}
                        </span>
                      )}
                      {debt(p.id) > 0 && <span className="text-destructive">owes {debt(p.id)}</span>}
                    </p>
                    {!!lots.length && (
                      <div className="mt-0.5 flex flex-wrap gap-0.5">
                        {lots.map((id) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setSelected(id)}
                            className="flex items-center gap-1 rounded border px-1 text-[0.65rem] leading-4 hover:bg-muted"
                          >
                            <span className="size-1.5 rounded-full" style={{ background: board.data?.fields?.find((f) => f.id === id)?.color }} />
                            {fieldName(id)}
                          </button>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {tab === "Bank" && (
            <>
        {running && (
          <LoanPanel
            gameId={gameId}
            version={state.version}
            meId={meId}
            loans={loans}
            options={moves}
            disabled={busy}
            playerName={playerName}
            onAct={act}
          />
        )}

              {!running && <p className="text-sm text-muted-foreground">The game is over.</p>}
            </>
          )}
          {tab === "Ranking" && (
        <Ranking
          standings={standingsOf(state)}
          seatOf={(id) => players.findIndex((p) => p.id === id)}
          playerName={playerName}
        />
          )}
          {tab === "Trade" && (
        <TradePanel
          // Trading works at any time, so it follows the game itself and not
          // the move currently on screen.
          trades={latest?.state.data?.trades}
          options={running && options?.version === latest?.version ? (options?.options ?? []) : []}
          disabled={busy}
          running={running}
          onAct={(action, params) => act(action, params, latest?.version)}
          meId={meId}
          fields={board.data.fields ?? []}
          houses={latest?.state.data?.houses}
          playerName={playerName}
          seat={(id) => {
            const index = Math.max(0, players.findIndex((p) => p.id === id));
            return { index, color: SEAT_COLORS[index % 8] };
          }}
        />
          )}
        </div>
        <ActionLog gameId={gameId} state={state} playing={playback.playing} names={names} />
      </aside>
    </div>
  );
}
