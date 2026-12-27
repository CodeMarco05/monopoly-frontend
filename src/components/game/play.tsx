"use client";

import { Report } from "./report";
import { Payment } from "./payment";
import { Auction } from "./auction";
import { Estate } from "./estate";
import { DiceBasket } from "@/three/board/basket";
import { useView } from "@/lib/view";
import { useStored } from "@/lib/sizes";
import { DragHandle } from "@/components/ui/drag-handle";
import { useEscape } from "@/hooks/use-escape";
import { Select } from "@/components/ui/select";
import { PieceDialog } from "@/three/avatar/piece-card";
import { Icon } from "@/three/ui/icon";
import { usePlayback } from "@/hooks/use-playback";
import { useQueue } from "@/hooks/use-queue";
import { TokenIcon } from "@/three/ui/icon";
import { useEffect, useState, useRef } from "react";
import { toast } from "sonner";
import { ErrorText } from "@/components/layout/error-text";
import { Board3D, hasWebGL } from "@/three/board/board-3d";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { ActionLog } from "./happenings";
import { Move, type Target } from "./moves";
import { LOAN_MOVES, LoanPanel } from "./loans";
import { Ranking, standingsOf } from "./ranking";
import { ROUTE_MOVES, Routes } from "./routes";
import { SPECIAL_MOVES, Specials } from "./specials";
import { TRADE_MOVES, TradeFor, TradePanel } from "./trade";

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
  // Opens by itself once, when the game is over.
  const [report, setReport] = useState<boolean>();
  const [side, setSide] = useStored("monopoly.side");
  const aside = useRef<HTMLElement>(null);
  const board = useApi<MapDefinition>(`/games/${gameId}/board`);
  const [busy, setBusy] = useState(false);
  const [prefs, change] = useView();
  // Without 3D support there is only the flat board.
  const flat = prefs.flat || !hasWebGL();
  const [selected, setSelected] = useState<string>();
  const [aiming, setAiming] = useState<Target & { version: number }>();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Players");
  useEscape(() => {
    setAiming(undefined);
    setSelected(undefined);
    setEstate(false);
  });
  const [choosing, setChoosing] = useState(false);
  // Looking over your own properties, and building on them.
  const [estate, setEstate] = useState(false);
  const [offer, setOffer] = useState<{ to: string; lot: string }>();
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

  const { current, phases } = state.state;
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
  const myLots = players.find((p) => p.id === meId)?.lots ?? [];
  const buildable = (moves.find((m) => m.name === "build")?.choices as string[] | undefined) ?? [];
  const build = (lot: string) => {
    if (!busy && !playback.playing && buildable.includes(lot)) act("build", { lot });
  };
  /** Why a house cannot go on a field of yours; the server has the last word. */
  const noBuilding = (id: string) => {
    const field = board.data?.fields?.find((f) => f.id === id);
    const max = field?.props?.house_rents?.length ?? 0;
    if (!field || !max || !myLots.includes(id) || buildable.includes(id)) return;
    const settings = board.data?.settings ?? {};
    if (settings.building_enabled === false) return "Building is switched off in this game.";
    if ((houses?.[id] ?? 0) >= max) return "It has all the houses it can take.";
    const missing = field.props?.group
      ? (board.data?.fields ?? []).filter((f) => f.props?.group === field.props?.group && !myLots.includes(f.id))
      : [];
    if (missing.length && !settings.build_without_group) return `You need the whole street group first. Missing: ${missing.map((f) => f.name).join(", ")}.`;
    if (!running || players[current]?.id !== meId) return "You can build on your turn.";
    const cost = field.props?.house_cost ?? 0;
    if ((players.find((p) => p.id === meId)?.cash ?? 0) < cost) return `You need ${cost} cash for a house.`;
    if (settings.even_building) return "Houses go up evenly: build on the rest of the group first.";
    return "Building is not possible at this moment of your turn.";
  };
  // On the map, your properties are marked while you look them over.
  const overview =
    estate && !target
      ? {
          lots: myLots,
          calm: true,
          onPick: build,
          tag: (lot: string) => {
            const count = houses?.[lot] ?? 0;
            const cost = board.data?.fields?.find((f) => f.id === lot)?.props?.house_cost;
            return buildable.includes(lot) ? { free: true, text: `+ HOUSE ${cost ?? ""}` } : { free: false, quiet: true, text: `${count} ${count === 1 ? "house" : "houses"}` };
          },
        }
      : undefined;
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
  // Bidding has its own box.
  const mainMoves = turnMoves.filter((m) => !SPECIAL_MOVES.includes(m.name) && !ROUTE_MOVES.includes(m.name) && m.name !== "bid" && m.name !== "pass");
  const auction = running && phase?.name === "auction" ? phase.data : undefined;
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
    <div
      className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[minmax(0,1fr)_var(--side,21rem)] lg:grid-rows-[minmax(0,1fr)]"
      style={side ? ({ "--side": `${side}px` } as React.CSSProperties) : undefined}
    >
      <div className="relative min-h-[24rem] min-w-0">
          {hasWebGL() && (
            <div className="absolute top-2 right-2 z-10 flex gap-1">
              {mine >= 0 && (
                <Button size="sm" variant={estate ? "default" : "secondary"} aria-pressed={estate} onClick={() => setEstate(!estate)}>
                  <Icon name="house" size={20} />
                  My properties
                </Button>
              )}
              {mine >= 0 && (
                <Button size="sm" variant="secondary" onClick={() => setChoosing(true)}>
                  <Icon name="person" size={20} />
                  My figure
                </Button>
              )}
              <Button size="sm" variant="secondary" onClick={() => change({ flat: !flat })}>
                {flat ? "Show 3D" : "Show 2D"}
              </Button>
            </div>
          )}
          {/* room below for the buttons, so they cover no field */}
          {flat ? (
            <div
              className={`grid h-full grid-rows-[minmax(0,1fr)] place-items-center overflow-hidden [&_svg]:max-h-full ${auction ? "pb-52" : target ? "pb-14" : mainMoves.length > 0 || turnMoves.some((m) => ROUTE_MOVES.includes(m.name)) ? "pb-32" : ""}`}
            >
              <Board
                definition={board.data}
                players={players}
                houses={houses}
                names={players.map((p) => playerName(p.id))}
                selected={selected}
                targets={target?.lots ?? overview?.lots ?? targets}
                forSale={phase?.name === "offer" ? lot : undefined}
                auction={phase?.name === "auction" ? lot : undefined}
                onSelect={setSelected}
                onPick={target ? pick : overview?.onPick}
                tag={target?.tag ?? overview?.tag}
              />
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
              picking={target ? { lots: target.lots, radius: target.radius, percent: target.percent, tag: target.tag, onPick: pick } : overview}
              forSale={phase?.name === "offer" ? lot : undefined}
              auction={phase?.name === "auction" ? lot : undefined}
              targets={targets}
              event={playback.entry}
              selected={selected}
              onSelect={setSelected}
            />
          )}
          {auction && (
            <Auction
              key={String(auction.lot)}
              lot={fieldName(String(auction.lot))}
              color={board.data.fields?.find((f) => f.id === auction.lot)?.color || "#334155"}
              price={board.data.fields?.find((f) => f.id === auction.lot)?.props?.price}
              high={Number(auction.high_bid ?? 0)}
              bidder={String(auction.high_bidder ?? "")}
              passed={(auction.passed as string[] | undefined) ?? []}
              players={players.map((p, seat) => ({ id: p.id, cash: p.cash, color: SEAT_COLORS[seat % 8], seat }))}
              meId={meId}
              bid={turnMoves.find((m) => m.name === "bid")}
              canPass={turnMoves.some((m) => m.name === "pass")}
              disabled={busy}
              playerName={playerName}
              onBid={(amount) => act("bid", { amount })}
              onPass={() => act("pass")}
            />
          )}
          {!target && (mainMoves.length > 0 || turnMoves.some((m) => ROUTE_MOVES.includes(m.name))) && (
            <div aria-label="Your moves" role="group" className="pointer-events-none absolute inset-x-0 bottom-10 z-10 flex justify-center px-2">
              <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl border bg-popover/95 p-2 shadow-2xl [&>button]:h-11 [&>button]:px-6 [&>button]:text-base">
                {mainMoves.map(move)}
                <Routes
                  options={turnMoves}
                  connections={board.data.connections ?? []}
                  cash={players.find((p) => p.id === meId)?.cash ?? 0}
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
                <Select
                  label="Target field"
                  className="w-44 shrink-0"
                  placeholder="Click a target, or choose…"
                  value=""
                  onChange={pick}
                  options={target.lots.map((id) => ({ value: id, label: target.label?.(id) ?? fieldName(id) }))}
                />
                <Button size="sm" variant="ghost" autoFocus onClick={() => setAiming(undefined)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
          {hasWebGL() && !estate && <DiceBasket roll={playback.roll} sides={Number(board.data.settings?.dice_sides ?? 6)} />}
          <Payment current={playback.entry} seatOf={(id) => players.findIndex((p) => p.id === id)} name={playerName} color={names.color} meId={meId} fieldName={fieldName} />
          {info && (
            <FieldCard
              field={info}
              start={info.id === board.data.start}
              houses={houses?.[info.id] ?? 0}
              owner={ownerOf(info.id)}
              damage={damage?.[info.id]}
              onBuild={buildable.includes(info.id) ? () => build(info.id) : undefined}
              blocked={noBuilding(info.id)}
              busy={busy || playback.playing}
              onClose={() => setSelected(undefined)}
            />
          )}
      </div>

      {(report ?? (!running && !playback.playing)) && (
        <Report
          gameId={gameId}
          over={!running}
          seatOf={(id) => players.findIndex((p) => p.id === id)}
          playerName={playerName}
          onClose={() => setReport(false)}
        />
      )}
      {offer && running && (
        <TradeFor
          start={offer}
          options={options?.version === latest?.version ? (options?.options ?? []) : []}
          meId={meId}
          disabled={busy}
          onAct={(action, params) => act(action, params, latest?.version)}
          onClose={() => setOffer(undefined)}
          fields={board.data.fields ?? []}
          houses={latest?.state.data?.houses}
          playerName={playerName}
          seat={(id) => {
            const index = Math.max(0, players.findIndex((p) => p.id === id));
            return { index, color: SEAT_COLORS[index % 8] };
          }}
        />
      )}
      {choosing && <PieceDialog seat={mine} color={SEAT_COLORS[mine % 8]} onClose={() => setChoosing(false)} />}

      <aside ref={aside} className="relative flex min-h-0 flex-col gap-2">
        <DragHandle
          axis="x"
          label="Width of the side panel"
          size={() => aside.current!.offsetWidth}
          min={260}
          max={640}
          onResize={(n) => setSide(n === null ? null : String(n))}
          className="absolute inset-y-0 -left-2.5 z-10 hidden lg:flex"
        />
        {/* one line for whose turn it is and the dice; more only when there is more to say */}
        <section aria-label="Turn" className="flex shrink-0 [&:not(:has(button,p))]:hidden flex-col gap-1 rounded-lg border bg-card px-2.5 py-1.5 text-xs">
          {phase?.name === "offer" && (
            <p>
              <strong>{fieldName(String(phase.data?.lot))}</strong> is for sale for {String(phase.data?.price)}.
            </p>
          )}
          {phase?.name === "move" && <p>{String(phase.data?.steps_left)} steps left. Choose a way.</p>}
          <div className="flex gap-1.5 empty:hidden [&>button]:h-7 [&>button]:flex-1">
            <Specials
              options={turnMoves}
              disabled={busy || playback.playing}
              atRisk={atRisk}
              cooldowns={(running && players.find((p) => p.id === meId)?.cooldowns) || {}}
              settings={board.data.settings ?? {}}
              onAct={act}
              onTarget={(t) => setAiming({ ...t, version: state.version })}
            />
          </div>
        </section>

        {estate ? (
          <Estate
            fields={board.data.fields ?? []}
            lots={myLots}
            houses={houses ?? {}}
            buildable={buildable}
            cash={players.find((p) => p.id === meId)?.cash ?? 0}
            disabled={busy || playback.playing}
            selected={selected}
            onSelect={setSelected}
            onBuild={build}
            buyers={
              running && options?.version === latest?.version
                ? ((options?.options?.find((o) => o.name === "propose_trade")?.choices as { partners?: { id: string; cash: number; lots: string[] | null }[] } | undefined)?.partners ?? [])
                : []
            }
            offers={(latest?.state.data?.trades?.open ?? []).filter((o) => o.from === meId)}
            person={(id) => ({ name: playerName(id), color: SEAT_COLORS[Math.max(0, players.findIndex((p) => p.id === id)) % 8] })}
            onSell={(to, lot, price) => act("propose_trade", { to, give: { lots: [lot] }, take: { money: price } }, latest?.version)}
            ownerOf={(lot) => {
              const seat = players.findIndex((p) => p.id !== meId && p.lots?.includes(lot));
              return seat < 0 ? undefined : { id: players[seat].id, name: playerName(players[seat].id), color: SEAT_COLORS[seat % 8] };
            }}
            onTrade={running && options?.options?.some((o) => o.name === "propose_trade") ? (to, lot) => setOffer({ to, lot }) : undefined}
            onClose={() => setEstate(false)}
          />
        ) : (
          <>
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
                const colorOf = (id: string) => board.data?.fields?.find((f) => f.id === id)?.color ?? "";
                const lots = [...(p.lots ?? [])].sort((a, b) => colorOf(a).localeCompare(colorOf(b)));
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
          onReport={() => setReport(true)}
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
          </>
        )}
        <ActionLog gameId={gameId} state={state} playing={playback.playing} names={names} />
      </aside>
    </div>
  );
}
