import type { Metadata } from "next";
import { CheckCircle2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Dashboard | Project Execute",
  description: "Authenticated workspace landing page.",
};

export default function DashboardPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12">
      <section
        aria-labelledby="dashboard-title"
        className="border-border bg-surface w-full max-w-md rounded-lg border p-6 text-center"
      >
        <div className="border-success-border bg-success-surface text-success mx-auto flex size-10 items-center justify-center rounded-full border">
          <CheckCircle2 className="size-5" aria-hidden="true" />
        </div>
        <h1
          id="dashboard-title"
          className="text-foreground mt-4 text-xl font-semibold leading-7 tracking-tight"
        >
          Dashboard
        </h1>
        <p className="text-muted-foreground mt-1.5 text-sm leading-5">
          You are signed in and ready to go. Workspace content will appear here
          soon.
        </p>
      </section>
    </main>
  );
}
