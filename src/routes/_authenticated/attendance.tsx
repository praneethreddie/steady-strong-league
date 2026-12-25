import { createFileRoute } from "@tanstack/react-router";
import { AttendancePage } from "@/components/fitstake-attendance";
export const Route = createFileRoute("/_authenticated/attendance")({
  head: () => ({
    meta: [
      { title: "Gym Attendance · FitStake" },
      {
        name: "description",
        content: "Gym Attendance for your FitStake fitness accountability journey.",
      },
      { property: "og:title", content: "Gym Attendance · FitStake" },
      { property: "og:description", content: "Build stronger habits, one day at a time." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AttendancePage,
});
