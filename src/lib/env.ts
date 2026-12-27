// Settings the browser needs. The server hands them over in /env.js when it
// runs, so one image works everywhere and nothing has to be set to build it.

export const ENV_NAMES = [
  "NEXT_PUBLIC_API_URL",
  "NEXT_PUBLIC_POCKET_ID_URL",
  "NEXT_PUBLIC_POCKET_ID_CLIENT_ID",
  "NEXT_PUBLIC_POCKET_ID_RESOURCE",
] as const;

type Name = (typeof ENV_NAMES)[number];

declare global {
  interface Window {
    __ENV?: Partial<Record<Name, string>>;
  }
}

/** Read when needed, not when the module loads: /env.js has run by then. */
const runtime = (name: Name) => (typeof window === "undefined" ? undefined : window.__ENV?.[name]);

export const apiUrl = () => runtime("NEXT_PUBLIC_API_URL") || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

export const pocketId = () => ({
  authority: runtime("NEXT_PUBLIC_POCKET_ID_URL") || process.env.NEXT_PUBLIC_POCKET_ID_URL,
  clientId: runtime("NEXT_PUBLIC_POCKET_ID_CLIENT_ID") || process.env.NEXT_PUBLIC_POCKET_ID_CLIENT_ID,
  resource: runtime("NEXT_PUBLIC_POCKET_ID_RESOURCE") || process.env.NEXT_PUBLIC_POCKET_ID_RESOURCE,
});
