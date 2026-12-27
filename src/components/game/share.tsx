"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api";
import { Icon } from "@/three/ui/icon";

/** The invite link and code of a waiting game. */
export function Share({
  gameId,
  code,
  isOwner,
  onChange,
}: {
  gameId: string;
  code: string;
  isOwner: boolean;
  onChange: () => void;
}) {
  async function copy(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${what} copied`);
    } catch {
      toast.error("Copying is not allowed here. Select the text instead.");
    }
  }

  async function renew() {
    if (!confirm("Make a new code? Links you have already sent stop working.")) return;
    try {
      await api(`/games/${gameId}/code`, { method: "POST" });
      onChange();
    } catch (e) {
      toast.error((e as ApiError).message);
    }
  }

  const link = `${window.location.origin}/join/${code}`;
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon name="key" size={36} className="icon-float" />
          Invite friends
        </CardTitle>
        <CardDescription>Anyone with this link or code can join, without the password.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <div className="flex gap-2">
          <Input readOnly aria-label="Invite link" value={link} onFocus={(e) => e.target.select()} />
          <Button onClick={() => copy(link, "Link")}>Copy link</Button>
        </div>
        <div className="flex items-center gap-2">
          <output aria-label="Join code" className="font-mono text-2xl font-bold tracking-[0.25em] select-all">
            {code}
          </output>
          <Button variant="outline" size="sm" onClick={() => copy(code, "Code")}>
            Copy
          </Button>
          {isOwner && (
            <Button variant="ghost" size="sm" className="ml-auto" onClick={renew}>
              New code
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
