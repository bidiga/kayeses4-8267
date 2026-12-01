import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { eq } from "drizzle-orm";
import { APIError } from "better-auth/api";
import { user } from "./database/auth-schema";
import { db } from "./database";

const website = new URL(process.env.WEBSITE_URL!);
const devPort = Number(process.env.SOMANKIDY_VITE_DEV_PORT);
const preview = process.env.NODE_ENV !== "production" && Number.isInteger(devPort) && devPort > 0 && devPort <= 65535;
const loopback = preview ? [`http://localhost:${devPort}`, `http://127.0.0.1:${devPort}`] : [];
const sandboxId = process.env.E2B_SANDBOX_ID;
// The preview proxy replaces its own Origin header with this exact sandbox origin.
const proxy = preview && sandboxId && /^[a-z0-9]+$/.test(sandboxId) ? [`https://${devPort}-${sandboxId}.e2b.app`] : [];
const publishedOrigin = "https://runable-app-somanki-rd57ssi.fly.dev";
const origins = [website.origin, publishedOrigin, ...loopback, ...proxy];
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
