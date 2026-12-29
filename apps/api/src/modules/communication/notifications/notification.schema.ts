import z from "zod";

export const listNotificationsQuerySchema = z.object({
  lu: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const notificationParamsSchema = z.object({
  id: z.string().trim().min(1, "Identifiant de notification invalide"),
});

export type ListNotificationsQuery = z.infer<
  typeof listNotificationsQuerySchema
>;
