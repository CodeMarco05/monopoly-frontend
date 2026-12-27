"use client";

import { ViewSettings } from "./view-settings";
import { Select } from "@/components/ui/select";
import { Icon, PlaceIcon } from "@/three/ui/icon";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { PageBarSlot } from "@/components/layout/page-bar";
import { useApi } from "@/hooks/use-api";
import { logout, useAuth } from "@/lib/auth";
import { setTheme, THEMES, useTheme, type ThemeId } from "@/lib/theme";

const LINKS = [
  ["/", "Games", "dice"],
  ["/maps", "Maps", "map"],
  ["/loans", "Loans", "coins"],
  ["/profile", "Profile", "person"],
] as const;

function Links({ path }: { path?: string }) {
  return LINKS.map(([href, label, icon]) => {
    const active =
      path !== undefined &&
      (href === "/" ? path === "/" || path.startsWith("/games") : path.startsWith(href));
    return (
      <Link key={href} href={href} aria-current={active ? "page" : undefined} className="nav-link flex items-center gap-1.5">
        {icon === "person" ? <Icon name={icon} size={30} /> : <PlaceIcon of={href === "/" ? "games" : href.slice(1)} size={34} />}
        {label}
      </Link>
    );
  });
}

function ActiveLinks() {
  return <Links path={usePathname()} />;
}

/** Shows only when the server does not answer its health check. */
function ServerDown() {
  const { error, reload } = useApi<{ status: string }>("/health");
  if (!error) return null;
  return (
    <button type="button" onClick={reload} title={error.message} className="text-destructive">
      Server unreachable · retry
    </button>
  );
}

export function SiteHeader() {
  const status = useAuth();
  const theme = useTheme();
  return (
    <header className="sticky top-0 z-40 border-b bg-popover">
      <nav className="mx-auto flex h-12 w-full max-w-[1700px] items-center gap-4 px-3 text-sm">
        <Link href="/" className="font-heading text-lg font-bold max-md:hidden">
          Monopoly
        </Link>
        <Suspense fallback={<Links />}>
          <ActiveLinks />
        </Suspense>
        <PageBarSlot />
        <ServerDown />
        <ViewSettings />
        <div className="flex items-center gap-2 text-muted-foreground">
          <span className="hidden sm:inline">World</span>
          <Select
            label="World"
            className="w-40"
            value={theme}
            onChange={(v) => setTheme(v as ThemeId)}
            options={Object.entries(THEMES).map(([value, label]) => ({ value, label }))}
          />
        </div>
        {status === "in" && (
          <Button variant="ghost" size="sm" onClick={() => logout()}>
            <Icon name="door" size={22} />
            Log out
          </Button>
        )}
      </nav>
    </header>
  );
}
