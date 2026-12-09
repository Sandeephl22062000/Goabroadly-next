import { z } from "zod";

// The password rules, shared by the account page, user management and their server actions.
export const passwordSchema = z
  .string()
  .min(12, "Use at least 12 characters")
  .max(200, "Use at most 200 characters")
  .refine(p => /[a-zA-Z]/.test(p) && /[^a-zA-Z]/.test(p), "Mix letters with numbers or symbols");

export const changePasswordSchema = z
  .object({ current: z.string().min(1, "Enter your current password"), next: passwordSchema, confirm: z.string() })
  .refine(v => v.next === v.confirm, { path: ["confirm"], message: "The two new passwords don't match" })
  .refine(v => v.next !== v.current, { path: ["next"], message: "Choose a password you haven't been using" });
