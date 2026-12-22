import { z } from "zod";

export const PASSWORD_RULE_MESSAGE =
  "Password minimal 8 karakter dan berisi huruf serta angka.";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Masukkan alamat email yang valid."));

// Supabase Auth hashes passwords with bcrypt, which ignores input beyond 72 bytes.
export const passwordSchema = z
  .string()
  .min(8, PASSWORD_RULE_MESSAGE)
  .max(72, "Password maksimal 72 karakter.")
  .regex(/\p{L}/u, PASSWORD_RULE_MESSAGE)
  .regex(/\p{Nd}/u, PASSWORD_RULE_MESSAGE);

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Masukkan password."),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Konfirmasi password tidak sama.",
  });
