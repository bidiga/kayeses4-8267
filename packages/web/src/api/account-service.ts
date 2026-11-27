import { count, eq } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { z } from "zod";
import { auth } from "./auth";
import { db } from "./database";
import { account, session, user } from "./database/auth-schema";

export const passwordRule = z.string().min(12).max(128);
export const accountInput = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email().trim().toLowerCase().max(254),
  role: z.enum(["admin", "agent", "lecteur"]),
  password: passwordRule,
});

export async function createAccount(input: z.infer<typeof accountInput>, firstAdmin = false) {
  const { name, email, role, password } = accountInput.parse(input);
  const { password: credentials } = await auth.$context;
  const hash = await credentials.hash(password);
  return db.transaction(async (tx) => {
    if (firstAdmin) {
      const [row] = await tx.select({ count: count() }).from(user);
      if (row?.count) return { created: false };
    }
    const id = crypto.randomUUID();
    const [created] = await tx.insert(user).values({ id, name, email, role }).onConflictDoNothing({ target: user.email }).returning({ id: user.id });
    if (!created) throw new ORPCError("CONFLICT", { message: "Cette adresse e-mail est déjà utilisée." });
    await tx.insert(account).values({ id: crypto.randomUUID(), userId: id, accountId: id, providerId: "credential", password: hash });
    return { created: true };
  });
}

export async function updateAccount(actorId: string, input: { id: string; name: string; role: string; active: boolean }) {
  return db.transaction(async (tx) => {
    const [actor] = await tx.select().from(user).where(eq(user.id, actorId));
    if (!actor?.active || actor.role !== "admin") throw new ORPCError("FORBIDDEN");
    if (actorId === input.id && (input.role !== "admin" || !input.active)) {
      throw new ORPCError("BAD_REQUEST", { message: "Tu ne peux pas désactiver ton propre accès administrateur." });
    }
    const [updated] = await tx.update(user).set({ name: input.name, role: input.role, active: input.active }).where(eq(user.id, input.id)).returning({ id: user.id });
    if (!updated) throw new ORPCError("NOT_FOUND");
    if (!input.active) await tx.delete(session).where(eq(session.userId, input.id));
    return { ok: true };
  });
}
