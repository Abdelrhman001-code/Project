import type { Metadata } from "next";
import { StudentsTeachersDashboard } from "@/features/students-teachers-dashboard/components/students-teachers-dashboard";

export const metadata: Metadata = {
  title: "Dashboard | Project Execute",
  description: "Read-only students and teachers records.",
};

export default function DashboardPage() {
  return (
    <div className="w-full p-4 sm:p-6 lg:p-8">
      <StudentsTeachersDashboard />
    </div>
  );
}
