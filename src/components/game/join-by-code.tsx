"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Icon } from "@/three/ui/icon";

/** Takes a code, or a whole invite link, to the page of that invite. */
export function JoinByCode() {
  const router = useRouter();
  return (
    <form
      className="flex items-center gap-2 rounded-xl border bg-card px-3 py-2"
      onSubmit={(e) => {
        e.preventDefault();
        const text = String(new FormData(e.currentTarget).get("code"));
        // Spaces and dashes don't count.
        const code = text.replace(/.*\/join\//, "").replace(/[\s-]/g, "");
        if (code) router.push(`/join/${encodeURIComponent(code)}`);
      }}
    >
      <Icon name="key" size={32} />
      <label htmlFor="join-code" className="text-sm font-semibold whitespace-nowrap">
        Got a code?
      </label>
      <Input id="join-code" name="code" required placeholder="K7QM-X2AB or an invite link" />
      <Button type="submit">Find game</Button>
    </form>
  );
}
