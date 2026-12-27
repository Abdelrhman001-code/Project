import type { Metadata } from "next";
import { StudentAnalyticsView } from "@/features/student-analytics/components/student-analytics-view";

export const metadata: Metadata = {
  title: "Analytics | Project Execute",
  description: "Live student analytics and demographic breakdowns.",
};

export default function AnalyticsPage() {
  return (
    <div className="w-full p-4 sm:p-6 lg:p-8">
      <StudentAnalyticsView />
    </div>
  );
}
