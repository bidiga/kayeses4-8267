import { createRequire } from "node:module";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { eq } from "drizzle-orm";
import { APIError } from "better-auth/api";
import { user } from "./database/auth-schema";
import { db } from "./database";

const website = new URL(process.env.WEBSITE_URL!);
const local = process.env.NODE_ENV !== "production";
const port: number = createRequire(import.meta.url)("../../../../__ports.cjs").website;
const loopback = local ? [`http://localhost:${port}`, `http://127.0.0.1:${port}`] : [];
const sandboxId = process.env.E2B_SANDBOX_ID;
// The preview proxy replaces its own Origin header with this exact sandbox origin.
const proxy = local && sandboxId && /^[a-z0-9]+$/.test(sandboxId) ? [`https://${port}-${sandboxId}.e2b.app`] : [];
const origins = [website.origin, ...loopback, ...proxy];
export const isTrustedOrigin = (origin: string) => origins.includes(origin);

export const auth = betterAuth({
  basePath: "/api/auth",
  baseURL: loopback.length ? { allowedHosts: loopback.map((origin) => new URL(origin).host), fallback: website.origin } : website.origin,
  trustedOrigins: origins,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "sqlite" }),
  emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 12, maxPasswordLength: 128 },
  user: { additionalFields: {
    role: { type: "string", defaultValue: "lecteur", input: false },
    active: { type: "boolean", defaultValue: true, input: false },
  } },
  databaseHooks: { session: { create: { before: async (session) => {
    const [row] = await db.select({ active: user.active }).from(user).where(eq(user.id, session.userId));
    if (!row?.active) throw new APIError("UNAUTHORIZED", { message: "Identifiants invalides" });
  } } } },
  session: { expiresIn: 60 * 60 * 12, updateAge: 60 * 60, cookieCache: { enabled: false } },
  rateLimit: { enabled: true, storage: "database", customRules: { "/sign-in/email": { window: 60, max: 8 } } },
});
