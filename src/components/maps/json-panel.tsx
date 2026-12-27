"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toDraft, type Draft } from "@/lib/map-model";

function parse(text: string): Draft | null {
  try {
    const value = JSON.parse(text);
    // Only what the editor needs to not crash; the server validates the rest.
    const list = (v: unknown, item: (i: Record<string, unknown>) => boolean) =>
      v == null || (Array.isArray(v) && v.every((i) => i && item(i)));
    const ok =
      value &&
      typeof value === "object" &&
      list(
        value.fields,
        (f) =>
          typeof f.id === "string" &&
          typeof f.name === "string" &&
          list(f.shape, (p) => Number.isFinite(p.x) && Number.isFinite(p.y)),
      ) &&
      list(value.connections, () => true);
    return ok ? toDraft(value) : null;
  } catch {
    return null;
  }
}

/** The raw definition, for bulk edits and pasting whole maps. */
export function JsonPanel({
  draft,
  readOnly,
  onApply,
}: {
  draft: Draft;
  readOnly: boolean;
  onApply: (d: Draft) => void;
}) {
  const [text, setText] = useState<string>();
  const shown = text ?? JSON.stringify(draft, null, 2);
  const parsed = text === undefined ? null : parse(text);

  return (
    <div className="flex flex-col gap-2">
      <Textarea
        aria-label="Definition (JSON)"
        className="h-[62vh] font-mono text-xs"
        spellCheck={false}
        readOnly={readOnly}
        value={shown}
        onChange={(e) => setText(e.target.value)}
      />
      {text !== undefined && (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            disabled={!parsed}
            onClick={() => {
              onApply(parsed!);
              setText(undefined);
            }}
          >
            Apply JSON
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setText(undefined)}
          >
            Discard
          </Button>
          {!parsed && <p className="text-sm text-destructive">Invalid JSON.</p>}
        </div>
      )}
    </div>
  );
}
