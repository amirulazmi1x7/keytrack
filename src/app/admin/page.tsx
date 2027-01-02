import type { Metadata } from "next";
import { StartPage } from "@/components/start-page";

export const metadata: Metadata = { title: "Admin | KeyTrack" };

export default function AdminPage() {
  return (
    <StartPage
      role="admin"
      title="Admin"
      comingNext="Halls, rooms and users will show here."
    />
  );
}
