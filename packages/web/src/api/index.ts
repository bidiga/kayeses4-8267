import type { RouterClient } from "@orpc/server";
import { createApp } from "./__core/app";
import { ping } from "./routes/ping";
import { streets, buildings, families, members } from "./routes/registry";
import { settings, stats, admin } from "./routes/admin";
import { accounts } from "./routes/accounts";
import { field } from "./routes/field";
import { auth, isTrustedOrigin } from "./auth";

export const router = {
  ping,
  streets,
  buildings,
  families,
  members,
  accounts,
  field,
  settings,
  stats,
  admin,
};

export type AppRouter = typeof router;
/** Typed client for the router — used by the web and mobile api clients. */
export type AppRouterClient = RouterClient<AppRouter>;

const app = createApp(router);

const authEndpoints = new Map([
  ["get-session", "GET"], ["sign-in/email", "POST"], ["sign-out", "POST"], ["change-password", "POST"],
]);
app.on(["GET", "POST"], "/api/auth/*", async (c) => {
  const endpoint = c.req.path.slice("/api/auth/".length);
  if (authEndpoints.get(endpoint) !== c.req.method) return c.notFound();
  const origin = c.req.header("Origin");
  if ((origin && !isTrustedOrigin(origin)) || c.req.header("Sec-Fetch-Site") === "cross-site") return c.text("Forbidden", 403);
  const response = await auth.handler(c.req.raw);
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "no-store");
  return new Response(response.body, { status: response.status, headers });
});

export default app;
