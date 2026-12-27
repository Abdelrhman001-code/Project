import { z } from "zod";

export const editNameSchema = z.object({
  name: z.string().trim().min(1, "Name cannot be empty."),
});

export type EditNameInput = z.infer<typeof editNameSchema>;
