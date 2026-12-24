import { z } from "zod";
import { AUTH_CONFIG } from "@/config/app";

export const nameSchema = z
  .string()
  .trim()
  .min(1, "Enter your full name.")
  .min(
    AUTH_CONFIG.nameMinLength,
    `Name must be at least ${AUTH_CONFIG.nameMinLength} characters.`,
  )
  .max(
    AUTH_CONFIG.nameMaxLength,
    `Name must be ${AUTH_CONFIG.nameMaxLength} characters or fewer.`,
  );

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Enter your email address.")
  .email("Enter a valid email address.");

export const passwordSchema = z
  .string()
  .min(1, "Enter a password.")
  .min(
    AUTH_CONFIG.passwordMinLength,
    `Password must be at least ${AUTH_CONFIG.passwordMinLength} characters.`,
  );

export const otpCodeSchema = z
  .string()
  .trim()
  .regex(
    new RegExp(`^\\d{${AUTH_CONFIG.otpLength}}$`),
    `Enter the ${AUTH_CONFIG.otpLength}-digit verification code.`,
  );

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
});

export const signUpSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export const verifyOtpSchema = z.object({
  email: emailSchema,
  code: otpCodeSchema,
});
