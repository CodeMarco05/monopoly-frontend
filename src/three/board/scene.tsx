"use client";

import { useEscape } from "@/hooks/use-escape";
import { useAvatar } from "@/lib/avatar";
import { MapControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useMemo, useRef, useState, type ComponentRef } from "react";
import { Vector3 } from "three";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/theme";
import { useView } from "@/lib/view";
import { Signs } from "./signs";
import type { Damage, LogEntry, MapDefinition, PlayerState } from "@/lib/types";
import { Actors } from "./actors";
import { Money } from "./money";
import { Follow } from "./follow";
import { FieldInspect, PlayerInspect } from "./inspectors";
import { Keys } from "./keys";
import { Lake } from "@/three/environment/lake";
import { layoutBoard } from "./geometry";
import { Roads } from "./roads";
import { Scenery } from "@/three/environment/scenery";
import { Targeting, type Picking } from "./targeting";
import { isDrama, Zoom } from "./zoom";
import { Tile } from "./tile";
import { Tokens } from "./tokens";
import { LOOKS } from "@/three/worlds";
import { material } from "@/three/engine/materials";

export type SceneProps = {
  definition: MapDefinition;
  players?: PlayerState[];
  playerNames?: string[];
  colors?: string[];
  current?: number;
  houses?: Record<string, number>;
  damage?: Record<string, Damage>;
  /** Lets the close-up view ask the server for a field's current values. */
  gameId?: string;
  forSale?: string;
  auction?: string;
  targets?: string[];
  selected?: string;
  /** The log entry being shown, to act it out. */
  event?: LogEntry;
  onSelect?: (id: string) => void;
  /** Turns by itself and has no buttons, as a backdrop. */
  showcase?: boolean;
  /** Set while a field has to be chosen. */
  picking?: Picking;
  /** Your seat, to show the figure you chose. */
  mine?: number;
  className?: string;
};

export default function Scene({
  definition,
  players = [],
  playerNames = [],
  colors = [],
  current,
  houses = {},
  damage = {},
  gameId,
  forSale,
  auction,
  targets = [],
  selected,
  event,
  onSelect,
  showcase = false,
  mine,
  picking,
  className = "h-[70vh]",
}: SceneProps) {
  const theme = useTheme();
  const [prefs] = useView();
  const avatar = useAvatar();
  const look = LOOKS[theme];
  const layout = useMemo(() => layoutBoard(definition), [definition]);
  const controls = useRef<ComponentRef<typeof MapControls>>(null);
  const focus = useRef(new Vector3());
  const [rotate, setRotate] = useState(showcase);
  const [wantsFollow, setFollow] = useState(true);
  const [picked, setPicked] = useState<string>();
  const chosen = selected ?? picked;
  useEscape(() => setPicked(undefined));
  // Picking a property lights up the rest of its group.
  const chosenField = definition.fields?.find((f) => f.id === chosen);
  const group = chosenField?.type === "property" ? chosenField.color : undefined;
  const canFollow = !showcase && current !== undefined && !!players[current];
  const drama = !picking && !showcase && isDrama(event) && prefs.zoom;
  const follow = canFollow && wantsFollow && !picking && !drama;

  // Far enough to see the whole board.
  const distance = layout.radius * 1.7 + 3;
  const home: [number, number, number] = [0, distance * 0.76, distance * 0.62];
  const shadow = layout.radius + 4;

  function view(position: [number, number, number]) {
    setFollow(false);
    const c = controls.current;
    if (!c) return;
    c.object.position.set(...position);
    c.target.set(0, 0, 0);
    c.update();
  }

  // Moving the board by hand takes the camera off the player.
  const press = useRef<{ x: number; y: number }>(null);


  const [inspected, setInspected] = useState<{ field?: string; seat?: number }>();

  /** What a tile shows, on the board and close up. */
  const tileState = (id: string) => {
    const owner = players.findIndex((p) => p.lots?.includes(id));
    return {
      isStart: id === layout.start,
      owner:
        owner < 0 ? undefined : { color: colors[owner % colors.length], name: playerNames[owner] ?? "Owned" },
      houses: houses[id] ?? 0,
      forSale: id === forSale,
      auction: id === auction,
      target: targets.includes(id),
      selected: id === chosen,
      grouped: !!group && id !== chosen && layout.byId.get(id)?.field.color === group,
      damaged: damage[id]?.percent,
      // Only in a game: previews of a map show every building.
      vacant: prefs.bare && players.length > 0 && owner < 0 && layout.byId.get(id)?.field.type === "property",
    };
  };
  const signLines = (id: string) => {
    const field = layout.byId.get(id)!.field;
    const { owner } = tileState(id);
    const p = field.props ?? {};
    return [
      field.name || field.type.replaceAll("_", " "),
      ...(prefs.signPrice && field.type === "property" ? [`${p.price ?? "?"} · rent ${p.rent ?? "?"}`] : []),
      ...(prefs.signPrice && field.type === "tax" && p.amount !== undefined ? [`pay ${p.amount}`] : []),
      ...(prefs.signOwner && owner ? [owner.name] : []),
    ];
  };
  const kindOrder = (index: number) =>
    layout.spots.slice(0, index).filter((s) => s.field.type === layout.spots[index].field.type).length;
  const fieldIndex = layout.spots.findIndex((s) => s.field.id === inspected?.field);
  const seated = inspected?.seat === undefined ? undefined : players[inspected.seat];

  return (
    <>
    <div
      className={`relative w-full overflow-hidden rounded-lg ${className}`}
      onPointerDown={(e) => {
        if ((e.target as Element).tagName === "CANVAS") press.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={(e) => {
        const from = press.current;
        if (from && e.buttons && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 6) {
          press.current = null;
          setFollow(false);
        }
      }}
    >
      <Canvas
        shadows="percentage"
        flat
        camera={{ position: home, fov: 42, near: 0.1, far: distance * 12 }}
        dpr={[1, 2]}
        aria-label="3D game board"
        onPointerMissed={() => setPicked(undefined)}
      >
        <color attach="background" args={[look.sky]} />
        <fog attach="fog" args={[look.sky, distance * 2, distance * 4.5]} />
        <ambientLight intensity={look.sun.ambient * 0.7} />
        <hemisphereLight args={[look.sky, "#4a4030", 0.7]} />
        <directionalLight
          key={shadow}
          position={[shadow * 0.6, shadow * 1.3, shadow * 0.4]}
          color={look.sun.color}
          intensity={look.sun.strength * 0.85}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          shadow-camera-left={-shadow}
          shadow-camera-right={shadow}
          shadow-camera-top={shadow}
          shadow-camera-bottom={-shadow}
          shadow-camera-far={shadow * 4}
        />
        <mesh position={[0, -0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={material(look.ground)} dispose={null}>
          <circleGeometry args={[distance * 4, 64]} onUpdate={(g) => scaleUv(g, distance * 3)} />
        </mesh>

        {layout.spots.map((spot, index) => {
          const id = spot.field.id;
          return (
            <Tile
              key={id}
              spot={spot}
              look={look}
              theme={theme}
              order={kindOrder(index)}
              index={index}
              onInspect={() => !picking && setInspected({ field: id })}
              onClick={() => {
                if (picking) {
                  if (picking.lots.includes(id)) picking.onPick(id);
                  return;
                }
                setPicked(id);
                onSelect?.(id);
              }}
              state={tileState(id)}
            />
          );
        })}
        <Roads layout={layout} look={look} theme={theme} />
        {!look.flat && prefs.scenery && (
          <>
            <Scenery layout={layout} look={look} theme={theme} />
            <Lake layout={layout} look={look} theme={theme} />
          </>
        )}
        <Tokens
          layout={layout}
          look={look}
          theme={theme}
          players={players}
          current={current}
          colors={colors}
          focus={focus}
          onInspect={(seat) => setInspected({ seat })}
          mine={mine}
          avatar={avatar}
          houses={houses}
        />
        {picking && <Targeting layout={layout} picking={picking} height={distance * 1.15} standing={{ houses, damage }} />}
        {prefs.money && <Money event={event} layout={layout} players={players} />}
        {prefs.signs && <Signs layout={layout} lines={(id) => signLines(id)} color={(id) => (tileState(id).owner ? layout.byId.get(id)?.field.color || "#3b6fd4" : undefined)} />}
        {drama && event && <Zoom event={event} layout={layout} players={players} />}
        {!look.flat && prefs.actors && <Actors event={event} layout={layout} players={players} focus={focus} />}

        <MapControls
          ref={controls}
          makeDefault
          enableDamping
          screenSpacePanning={false}
          zoomToCursor={!follow}
          autoRotate={rotate}
          autoRotateSpeed={0.6}
          enableZoom={!showcase}
          enablePan={!showcase}
          maxPolarAngle={Math.PI / 2.4}
          minDistance={3}
          maxDistance={distance * 2.5}
        />
        {!showcase && <Keys onMove={() => setFollow(false)} />}
        {follow && <Follow focus={focus} turnKey={current} />}
      </Canvas>

      {!showcase && (
        <>
          <div className="absolute top-2 left-2 flex gap-1 rounded-lg border bg-popover p-1">
            {canFollow && (
              <Button size="sm" variant={follow ? "default" : "ghost"} aria-pressed={follow} onClick={() => setFollow(true)}>
                Follow player
              </Button>
            )}
            <Button size="sm" variant={follow ? "ghost" : "secondary"} onClick={() => view(home)}>
              Whole board
            </Button>
            <Button size="sm" variant="ghost" onClick={() => view([0, distance * 1.15, 0.01])}>
              Top
            </Button>
            <Button size="sm" variant={rotate ? "secondary" : "ghost"} aria-pressed={rotate} onClick={() => setRotate(!rotate)}>
              Rotate
            </Button>
          </div>
          {prefs.hints && <p className="pointer-events-none absolute bottom-2 left-2 rounded bg-popover px-2 py-1 text-xs text-muted-foreground">
            Double-click to look closer · drag or WASD to move · right-drag or Q E to turn · scroll to zoom
          </p>}
        </>
      )}
    </div>
    {fieldIndex >= 0 && (
      <FieldInspect
        spot={layout.spots[fieldIndex]}
        state={tileState(layout.spots[fieldIndex].field.id)}
        look={look}
        theme={theme}
        order={kindOrder(fieldIndex)}
        index={fieldIndex}
        players={players}
        names={playerNames}
        gameId={gameId}
        onClose={() => setInspected(undefined)}
      />
    )}
    {seated && (
      <PlayerInspect
        player={seated}
        seat={inspected!.seat!}
        name={playerNames[inspected!.seat!] ?? `Player ${inspected!.seat! + 1}`}
        color={colors[inspected!.seat! % colors.length]}
        look={look}
        theme={theme}
        avatar={inspected!.seat === mine ? avatar : undefined}
        fieldName={(id) => layout.byId.get(id)?.field.name || id}
        onClose={() => setInspected(undefined)}
      />
    )}
    </>
  );
}

/** The ground is one big disc: repeat its texture instead of stretching it. */
function scaleUv(geometry: import("three").BufferGeometry, times: number) {
  if (geometry.userData.scaled) return;
  geometry.userData.scaled = true;
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * times, uv.getY(i) * times);
  uv.needsUpdate = true;
}
