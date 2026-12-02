import { z } from "zod";

export const raiseTicketSchema = z.object({
  category: z.string().trim().min(1, "Issue category is required."),
  subject: z
    .string()
    .trim()
    .min(5, "Subject must be at least 5 characters.")
    .max(220, "Subject must be 220 characters or fewer."),
  message: z
    .string()
    .trim()
    .min(10, "Please describe your issue in at least 10 characters.")
    .max(5000, "Detailed description must be 5,000 characters or fewer."),
});
