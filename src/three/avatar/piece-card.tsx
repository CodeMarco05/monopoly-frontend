"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const AvatarPicker = dynamic(() => import("./avatar-picker"), { ssr: false });

export function PieceCard({ seat, color }: { seat?: number; color?: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Your piece</CardTitle>
      </CardHeader>
      <CardContent>
        <AvatarPicker seat={seat} color={color} />
      </CardContent>
    </Card>
  );
}

/** The same choice on top of a running game. */
export function PieceDialog({ seat, color, onClose }: { seat: number; color: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  return (
    <dialog
      ref={ref}
      aria-label="Your figure"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="inspect m-auto w-[min(32rem,94vw)] rounded-2xl border bg-card p-0 text-card-foreground shadow-2xl"
    >
      <div className="flex flex-col gap-3 p-5">
        <h2 className="font-heading text-xl font-semibold">Your figure</h2>
        <AvatarPicker seat={seat} color={color} />
        <Button onClick={onClose}>Done</Button>
      </div>
    </dialog>
  );
}
