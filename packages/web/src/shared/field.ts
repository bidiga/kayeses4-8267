import { z } from "zod";

export const FIELD_TYPES = ["habitation", "commerce", "religieux", "education", "sante", "administratif", "autre"] as const;
export const FIELD_STATUSES = ["occupe", "vacant", "construction"] as const;
export const fieldInput = z.object({
  requestId: z.string().uuid(),
  ownerId: z.string().uuid(),
  type: z.enum(FIELD_TYPES),
  status: z.enum(FIELD_STATUSES),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  accuracy: z.number().nonnegative().nullable(),
  notes: z.string().trim().max(400),
});
export type FieldInput = z.infer<typeof fieldInput>;
