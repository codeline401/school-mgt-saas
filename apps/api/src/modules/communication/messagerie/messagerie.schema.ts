import z from "zod";

export const createConversationSchema = z.object({
  sujet: z
    .string()
    .trim()
    .min(1, "Le sujet de conversation est requis")
    .max(150, "Le sujet de conversation ne peut pas dépasser 150 caractères"),
  destinataireId: z
    .string()
    .trim()
    .min(1, "Identifiant du destinataire invalide"),
  contenu: z
    .string()
    .trim()
    .min(1, "Le contenu du message est requis")
    .max(5000, "Le contenu du message ne peut pas dépasser 5000 caractères"),
  clientRequestId: z.string().trim().min(1).max(100).optional(),
});

export const sendMessageSchema = z.object({
  contenu: z
    .string()
    .trim()
    .min(1, "Le contenu du message est requis")
    .max(5000, "Le contenu du message ne peut pas dépasser 5000 caractères"),
  clientRequestId: z.string().trim().min(1).max(100).optional(),
});

export type CreateConversationInput = z.infer<typeof createConversationSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
