import "server-only";
import { z } from "zod";
import { getPublicEnv, type PublicEnv } from "./env.public";

export interface ServerEnv extends PublicEnv {
  readonly supabaseServiceRoleKey: string;
}

const serverEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z
    .string()
    .trim()
    .min(1, "Missing required environment variable: SUPABASE_SERVICE_ROLE_KEY"),
});

/**
 * Returns validated server-only environment variables alongside the public
 * Supabase configuration. Never import this file from client code.
 */
export function getServerEnv(): ServerEnv {
  const publicEnv = getPublicEnv();
  const parsed = serverEnvSchema.safeParse({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  });

  if (!parsed.success) {
    const firstMessage =
      parsed.error.issues[0]?.message ??
      "Invalid server environment configuration";
    throw new Error(firstMessage);
  }

  return {
    ...publicEnv,
    supabaseServiceRoleKey: parsed.data.SUPABASE_SERVICE_ROLE_KEY,
  };
}
