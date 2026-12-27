"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Board3D, hasWebGL } from "@/three/board/board-3d";
import { useApi } from "@/hooks/use-api";
import { api, ApiError } from "@/lib/api";
import {
  addField,
  center,
  connect,
  duplicateField,
  FIELD_TYPES,
  MAX_FIELDS,
  move,
  removeField,
  toDraft,
  typeLabel,
  updateField,
  fieldSize,
  type Draft,
} from "@/lib/map-model";
import type { GameMap, Point } from "@/lib/types";
import { Icon } from "@/three/ui/icon";
import { block } from "./block-types";
import { Canvas, DRAG_TYPE, fitView, type Selection } from "./canvas";
import { Inspector } from "./inspector";
import { JsonPanel } from "./json-panel";
import { DEFAULT_SETTINGS, Settings } from "./settings";

const NEW_MAP: Draft = addField(
  { start: "go", fields: [], connections: [] },
  "plain",
  { x: 0, y: 0 },
).draft;

const TABS = ["Board", "3D", "Settings", "JSON"] as const;

export function MapEditor({ map, owned }: { map?: GameMap; owned: boolean }) {
  const router = useRouter();
  const info = useApi<{
    field_types: string[];
    default_settings: Record<string, unknown>;
  }>("/maps/field-types");
  const types = info.data?.field_types ?? Object.keys(FIELD_TYPES);

  const [name, setName] = useState(map?.name ?? "");
  const [isPublic, setPublic] = useState(map?.public ?? false);
  const [history, setHistory] = useState(() => ({
    past: [] as Draft[],
    draft: map ? toDraft(map.definition) : NEW_MAP,
    future: [] as Draft[],
  }));
  const { draft } = history;
  const [view, setView] = useState(() => fitView(draft));
  const [selection, setSelection] = useState<Selection>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>(
    // Maps you cannot edit open straight in 3D.
    () => (!owned && hasWebGL() ? "3D" : "Board"),
  );
  const [snap, setSnap] = useState(true);
  const [chain, setChain] = useState(true);
  const [problems, setProblems] = useState(map?.problems ?? []);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // `change` is for the steps of a drag, `commit` for one undoable edit.
  const change = (next: Draft) => {
    setHistory((h) => ({ ...h, draft: next }));
    setDirty(true);
  };
  const checkpoint = () =>
    setHistory((h) => ({
      past: [...h.past.slice(-99), h.draft],
      draft: h.draft,
      future: [],
    }));
  const commit = (next: Draft) => {
    if (next === draft) return;
    checkpoint();
    change(next);
  };
  const undo = () => {
    setHistory((h) =>
      h.past.length
        ? {
            past: h.past.slice(0, -1),
            draft: h.past.at(-1)!,
            future: [h.draft, ...h.future],
          }
        : h,
    );
    setDirty(true);
  };
  const redo = () => {
    setHistory((h) =>
      h.future.length
        ? {
            past: [...h.past, h.draft],
            draft: h.future[0],
            future: h.future.slice(1),
          }
        : h,
    );
    setDirty(true);
  };

  const selectedField =
    selection?.kind === "field"
      ? draft.fields.find((f) => f.id === selection.id)
      : undefined;

  function add(type: string, at?: Point) {
    if (draft.fields.length >= MAX_FIELDS) {
      return toast.error(`A map can have at most ${MAX_FIELDS} fields`);
    }
    // Without a drop position: right of the selected field, else in the middle.
    const size = fieldSize(draft.fields);
    const near = selectedField && move(selectedField.shape, size * 1.4, 0);
    const added = addField(
      draft,
      type,
      at ??
        (near
          ? center(near)
          : { x: view.x + view.w / 2, y: view.y + view.h / 2 }),
    );
    commit(
      chain && selectedField
        ? connect(added.draft, selectedField.id, added.id)
        : added.draft,
    );
    setSelection({ kind: "field", id: added.id });
  }

  /** A new field at the end of an arrow from another one. */
  function extend(type: string, at: Point, from: string) {
    if (draft.fields.length >= MAX_FIELDS) {
      return toast.error(`A map can have at most ${MAX_FIELDS} fields`);
    }
    const added = addField(draft, type, at);
    commit(connect(added.draft, from, added.id));
    setSelection({ kind: "field", id: added.id });
  }

  function duplicate() {
    if (!selectedField || draft.fields.length >= MAX_FIELDS) return;
    const added = duplicateField(draft, selectedField);
    commit(added.draft);
    setSelection({ kind: "field", id: added.id });
  }

  function remove() {
    if (selection?.kind === "field") commit(removeField(draft, selection.id));
    if (selection?.kind === "connection") {
      commit({
        ...draft,
        connections: draft.connections.filter(
          (c) => c.from !== selection.from || c.to !== selection.to,
        ),
      });
    }
    setSelection(null);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const key = e.key.toLowerCase();
    const mod = e.metaKey || e.ctrlKey;
    const arrows: Record<string, [number, number]> = {
      arrowleft: [-1, 0],
      arrowright: [1, 0],
      arrowup: [0, -1],
      arrowdown: [0, 1],
    };
    if (key === "escape") return setSelection(null);
    if (!owned) return;
    if (mod && key === "z") {
      if (e.shiftKey) redo();
      else undo();
    } else if (mod && key === "d") duplicate();
    else if (key === "delete" || key === "backspace") remove();
    else if (arrows[key] && selectedField) {
      const step = fieldSize(draft.fields) / (e.shiftKey ? 5 : 20);
      const [x, y] = arrows[key];
      commit(
        updateField(draft, selectedField.id, {
          shape: move(selectedField.shape, x * step, y * step),
        }),
      );
    } else return;
    e.preventDefault();
  }

  async function run(task: () => Promise<void>) {
    setBusy(true);
    try {
      await task();
    } catch (e) {
      toast.error((e as ApiError).message);
    }
    setBusy(false);
  }

  const save = () =>
    run(async () => {
      if (!name.trim()) return void toast.error("Give the map a name");
      const saved = await api<GameMap>(map ? `/maps/${map.id}` : "/maps", {
        method: map ? "PUT" : "POST",
        body: { name: name.trim(), public: isPublic, definition: draft },
      });
      setProblems(saved.problems ?? []);
      setDirty(false);
      toast.success("Map saved");
      if (!map) router.replace(`/maps/${saved.id}`);
    });

  const copy = () =>
    run(async () => {
      const saved = await api<GameMap>("/maps", {
        method: "POST",
        body: { name: `${name} (copy)`, public: false, definition: draft },
      });
      toast.success("Copied to your maps");
      router.push(`/maps/${saved.id}`);
    });

  const destroy = () =>
    run(async () => {
      if (!confirm(`Delete "${name}"?`)) return;
      await api(`/maps/${map!.id}`, { method: "DELETE" });
      setDirty(false);
      router.replace("/maps");
    });

  const check = (label: string, value: boolean, set: (v: boolean) => void) => (
    <label className="flex items-center gap-1 text-sm">
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => set(e.target.checked)}
      />
      {label}
    </label>
  );

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <Input
          className="w-56"
          aria-label="Map name"
          placeholder="Map name"
          readOnly={!owned}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setDirty(true);
          }}
        />
        {owned ? (
          <>
            {check("Public", isPublic, (v) => {
              setPublic(v);
              setDirty(true);
            })}
            <Button disabled={busy} onClick={save}>
              Save{dirty ? " •" : ""}
            </Button>
            <Button
              variant="outline"
              disabled={!history.past.length}
              onClick={undo}
            >
              Undo
            </Button>
            <Button
              variant="outline"
              disabled={!history.future.length}
              onClick={redo}
            >
              Redo
            </Button>
            {map && (
              <Button variant="destructive" disabled={busy} onClick={destroy}>
                Delete map
              </Button>
            )}
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">Read only.</p>
            <Button disabled={busy} onClick={copy}>
              Copy to my maps
            </Button>
          </>
        )}
        <span className="ml-auto text-sm text-muted-foreground">
          {draft.fields.length} fields · {draft.connections.length} connections
        </span>
      </div>

      {problems.length > 0 && (
        <ul className="list-disc rounded-lg border border-destructive/40 py-2 pr-2 pl-6 text-sm text-destructive">
          {problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((t) => (
          <Button
            key={t}
            size="sm"
            variant={tab === t ? "secondary" : "ghost"}
            aria-pressed={tab === t}
            onClick={() => setTab(t)}
          >
            {t}
          </Button>
        ))}
        {tab === "Board" && (
          <div className="ml-auto flex flex-wrap items-center gap-3">
            {owned && check("Snap to grid", snap, setSnap)}
            {owned && check("Connect new fields", chain, setChain)}
            <Button
              size="sm"
              variant="outline"
              onClick={() => setView(fitView(draft))}
            >
              Fit view
            </Button>
          </div>
        )}
      </div>

      {tab === "Board" && (
        <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[11rem_1fr_17rem] lg:grid-rows-[minmax(0,1fr)]">
          <div className="flex min-h-0 flex-wrap content-start gap-2 lg:flex-col lg:flex-nowrap lg:overflow-y-auto">
            {owned && <p className="text-xs font-semibold text-muted-foreground">Blocks</p>}
            {owned &&
              types.map((type) => (
                <button
                  key={type}
                  type="button"
                  title={`${block(type).text}. Drag onto the board, or click.`}
                  className="preset flex shrink-0 cursor-grab items-center gap-2 rounded-xl border border-l-4 p-1.5 text-left text-sm font-semibold transition-transform"
                  style={{ borderLeftColor: FIELD_TYPES[type]?.color ?? "#9ca3af" }}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData(DRAG_TYPE, type)}
                  onClick={() => add(type)}
                >
                  <Icon name={block(type).icon} size={34} />
                  {typeLabel(type)}
                </button>
              ))}
          </div>
          <Canvas
            draft={draft}
            selection={selection}
            view={view}
            snap={snap}
            readOnly={!owned}
            onSelect={setSelection}
            onView={setView}
            onCheckpoint={checkpoint}
            onChange={change}
            onCommit={commit}
            onDropType={add}
            onKeyDown={onKeyDown}
            types={types}
            onExtend={extend}
          />
          <div className="min-h-0 overflow-y-auto p-1">
            <Inspector
              draft={draft}
              types={types}
              selection={selection}
              readOnly={!owned}
              onCommit={commit}
              onSelect={setSelection}
              onDuplicate={duplicate}
              onDelete={remove}
            />
          </div>
        </div>
      )}
      {tab === "3D" &&
        (hasWebGL() ? (
          <div className="min-h-[20rem] flex-1">
          <Board3D
            className="h-full"
            definition={draft}
            selected={selectedField?.id}
            onSelect={(id) => setSelection({ kind: "field", id })}
          />
          </div>
        ) : (
          <p className="text-sm">This browser cannot show 3D (no WebGL 2).</p>
        ))}
      {tab === "Settings" && (
        <div className="min-h-0 overflow-y-auto">
        <Settings
          draft={draft}
          defaults={info.data?.default_settings ?? DEFAULT_SETTINGS}
          readOnly={!owned}
          onCommit={commit}
        />
        </div>
      )}
      {tab === "JSON" && (
        <JsonPanel draft={draft} readOnly={!owned} onApply={commit} />
      )}
    </div>
  );
}
