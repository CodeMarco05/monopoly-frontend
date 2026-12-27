"use client";

// Login with Pocket ID: authorization code with PKCE, as a public client.
import { User, UserManager, WebStorageStateStore } from "oidc-client-ts";
import { useSyncExternalStore } from "react";
import { pocketId } from "./env";

export const authConfigured = () => {
  const { authority, clientId } = pocketId();
  return !!(authority && clientId);
};
export const CALLBACK_PATH = "/auth/callback";

export type AuthStatus = "loading" | "in" | "out";

let manager: UserManager | undefined;
let status: AuthStatus = "loading";
const listeners = new Set<() => void>();

function setStatus(next: AuthStatus) {
  status = next;
  listeners.forEach((l) => l());
}

function getManager() {
  if (manager) return manager;
  const { authority, clientId, resource } = pocketId();
  manager = new UserManager({
    authority: authority!,
    client_id: clientId!,
    redirect_uri: window.location.origin + CALLBACK_PATH,
    post_logout_redirect_uri: window.location.origin,
    scope: "openid profile",
    resource: resource || undefined,
    extraTokenParams: resource ? { resource } : undefined,
    // getToken() renews instead: the built-in renewal leaves out the resource.
    automaticSilentRenew: false,
    userStore: new WebStorageStateStore({ store: window.localStorage }),
  });
  manager.events.addUserLoaded(() => setStatus("in"));
  manager.events.addUserUnloaded(() => setStatus("out"));
  manager.events.addAccessTokenExpired(() => void getToken());
  return manager;
}

let renewing: Promise<User | null> | undefined;

/** A valid access token, renewed if needed. `null` when logged out. */
export async function getToken(): Promise<string | null> {
  if (!authConfigured()) return null;
  const { resource } = pocketId();
  const users = getManager();
  let user = await users.getUser();
  // Renew a bit early, so the token does not run out on the way.
  if (user && (user.expires_in ?? Infinity) < 30) {
    // A refresh token works only once, so concurrent callers share one renewal.
    renewing ??= (
      user.refresh_token
        ? users.signinSilent({ resource: resource || undefined })
        : Promise.resolve(null)
    )
      .catch(() => null)
      .finally(() => (renewing = undefined));
    user = await renewing;
    if (!user) await users.removeUser();
  }
  return user?.access_token ?? null;
}

export function login() {
  const { pathname, search } = window.location;
  return getManager().signinRedirect({ state: pathname + search });
}

let callback: Promise<string> | undefined;

/** Finishes the login and returns the page to go back to. */
export function completeLogin() {
  // The code can only be redeemed once, even if React runs the effect twice.
  callback ??= getManager()
    .signinCallback()
    .then((user) => (typeof user?.state === "string" ? user.state : "/"))
    .finally(() => setTimeout(() => (callback = undefined)));
  return callback;
}

/** Forgets the token, for example after the server rejected it. */
export function dropSession() {
  return getManager().removeUser();
}

export async function logout() {
  try {
    await getManager().signoutRedirect();
  } catch {
    await dropSession();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const check = () =>
    getToken().then(
      (token) => setStatus(token ? "in" : "out"),
      () => setStatus("out"),
    );
  void check();
  // Another tab logged in or out.
  window.addEventListener("storage", check);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", check);
  };
}

export function useAuth(): AuthStatus {
  return useSyncExternalStore(
    subscribe,
    () => status,
    () => "loading" as const,
  );
}
