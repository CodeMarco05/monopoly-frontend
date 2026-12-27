"use client";

import dynamic from "next/dynamic";
import type { SceneName } from "@/three/ui/diorama";
import { Icon } from "@/three/ui/icon";
import type { IconName } from "@/three/ui/icon-models";

const Diorama = dynamic(() => import("@/three/ui/diorama"), { ssr: false });

/** Title row every page starts with; main pages get a 3D scene as a banner. */
export function PageHeader({
  title,
  description,
  scene,
  icon,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  scene?: SceneName;
  icon?: IconName;
  children?: React.ReactNode;
}) {
  return (
    <div className={scene ? "banner shrink-0" : "flex flex-wrap items-end justify-between gap-3 border-b pb-4"}>
      <div className={scene ? "relative z-10 flex flex-col justify-center gap-2 px-6 py-3" : "flex items-center gap-3"}>
        {icon && <Icon name={icon} size={scene ? 48 : 40} />}
        <div>
          <h1 className={scene ? "text-3xl font-bold" : "text-2xl font-semibold"}>{title}</h1>
          {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        </div>
        {scene && children && <div className="flex items-center gap-2">{children}</div>}
      </div>
      {scene ? (
        <div className="h-36 min-w-0">
          <Diorama scene={scene} />
        </div>
      ) : (
        children && <div className="flex items-center gap-2">{children}</div>
      )}
    </div>
  );
}

export function Empty({ title, icon = "map", children }: { title: string; icon?: IconName; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed p-10 text-center">
      <Icon name={icon} size={96} className="icon-float" />
      <p className="mt-2 font-medium">{title}</p>
      {children && <div className="mt-1 text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}
