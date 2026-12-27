"use client";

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
        <label className=" flex items-center gap-2 text-muted-foreground">
          <span className="hidden sm:inline">World</span>
          <select
            className="h-8 rounded-lg border bg-background px-2 text-foreground"
            value={theme}
            onChange={(e) => setTheme(e.target.value as ThemeId)}
          >
            {Object.entries(THEMES).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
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
