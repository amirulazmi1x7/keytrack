import type { Metadata } from "next";
import { StaffStartPage } from "@/components/staff-start-page";

export const metadata: Metadata = { title: "Admin | KeyTrack" };

export default function AdminPage() {
  return (
    <StaffStartPage
      role="admin"
      title="Admin"
      comingNext="Halls, rooms and users will show here."
    />
  );
}
