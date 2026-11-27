import { ORPCError } from "@orpc/server";
import { auth, isTrustedOrigin } from "../auth";
import { base } from "../__core/app";

export const signedIn = base.use(async ({ context, next }) => {
  const origin = context.headers.get("origin");
  if ((origin && !isTrustedOrigin(origin)) || context.headers.get("sec-fetch-site") === "cross-site") {
    throw new ORPCError("FORBIDDEN");
  }
  const session = await auth.api.getSession({ headers: context.headers });
  if (!session?.user.active) throw new ORPCError("UNAUTHORIZED");
  const role = session.user.role;
  if (role !== "admin" && role !== "agent" && role !== "lecteur") throw new ORPCError("FORBIDDEN");
  return next({ context: { user: session.user, role } });
});

export const editRegistry = signedIn.use(({ context, next }) => {
  if (context.role === "lecteur") throw new ORPCError("FORBIDDEN");
  return next();
});

export const adminOnly = signedIn.use(({ context, next }) => {
  if (context.role !== "admin") throw new ORPCError("FORBIDDEN");
  return next();
});
