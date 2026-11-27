import { z } from "zod";
import { db } from "../database";
import { user } from "../database/auth-schema";
import { adminOnly, signedIn } from "../middleware/auth";
import { accountInput, createAccount, updateAccount } from "../account-service";

export const accounts = {
  me: signedIn.handler(({ context }) => ({ id: context.user.id, name: context.user.name, role: context.role })),
  list: adminOnly.handler(() => db.select({ id: user.id, name: user.name, email: user.email, role: user.role, active: user.active }).from(user).orderBy(user.name)),
  create: adminOnly.input(accountInput).handler(({ input }) => createAccount(input)),
  update: adminOnly.input(accountInput.omit({ email: true, password: true }).extend({ id: z.string().uuid(), active: z.boolean() })).handler(({ context, input }) => updateAccount(context.user.id, input)),
};
