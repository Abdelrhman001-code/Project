import type { Metadata } from "next";
import { AuthGate } from "@/features/auth/components/auth-gate";

export const metadata: Metadata = {
  title: "Sign in | Project Execute",
  description:
    "Sign in, create an account, or verify your email address to access the dashboard.",
};

interface LoginPageProps {
  searchParams: Promise<{ error?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { error } = await searchParams;
  return <AuthGate initialOAuthError={error ?? null} />;
}
