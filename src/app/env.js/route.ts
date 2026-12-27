import { connection } from "next/server";
import { ENV_NAMES } from "@/lib/env";

/** The settings of the running server, as a script for the browser. */
export async function GET() {
  // Read on each request, not once while building.
  await connection();
  // Looked up by a variable: `process.env.NEXT_PUBLIC_…` would be fixed at build.
  const all = process.env;
  const set = Object.fromEntries(ENV_NAMES.flatMap((name) => (all[name] ? [[name, all[name]]] : [])));
  return new Response(`window.__ENV=${JSON.stringify(set)};`, {
    headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-store" },
  });
}
