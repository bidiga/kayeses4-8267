import { ORPCError } from "@orpc/server";
import { eq, sql } from "drizzle-orm";
import { fieldInput } from "../../shared/field";
import { editRegistry } from "../middleware/auth";
import { db } from "../database";
import { buildings, fieldReceipts, settings } from "../database/schema";

export const field = {
  submit: editRegistry.input(fieldInput).handler(({ input, context }) => {
    if (input.ownerId !== context.user.id) throw new ORPCError("FORBIDDEN");
    return db.transaction(async (tx) => {
      const [existing] = await tx.select().from(fieldReceipts).where(eq(fieldReceipts.requestId, input.requestId));
      if (existing) {
        if (existing.ownerId !== context.user.id) throw new ORPCError("FORBIDDEN");
        return { id: existing.buildingId, number: existing.number };
      }
      const [pref] = await tx.select().from(settings).where(eq(settings.key, "platePrefix"));
      // Dedicated series until a street is assigned; receipts retain issued numbers.
      const series = `${pref?.value || "SMK"}-T-`;
      const [seq] = await tx.select({ n: sql<number>`max(cast(substr(${fieldReceipts.number}, ${series.length + 1}) as integer))` }).from(fieldReceipts).where(sql`substr(${fieldReceipts.number}, 1, ${series.length}) = ${series}`);
      const [manual] = await tx.select({ n: sql<number>`max(cast(substr(${buildings.number}, ${series.length + 1}) as integer))` }).from(buildings).where(sql`substr(${buildings.number}, 1, ${series.length}) = ${series}`);
      const number = series + String(Math.max(seq?.n ?? 0, manual?.n ?? 0) + 1).padStart(3, "0");
      const [row] = await tx.insert(buildings).values({ number, type: input.type, status: input.status, lat: input.lat, lng: input.lng, notes: input.notes || null }).returning({ id: buildings.id });
      if (!row) throw new ORPCError("INTERNAL_SERVER_ERROR");
      await tx.insert(fieldReceipts).values({ requestId: input.requestId, ownerId: context.user.id, buildingId: row.id, number });
      return { id: row.id, number };
    });
  }),
};
