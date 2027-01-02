import type { Metadata } from "next";
import { StartPage } from "@/components/start-page";

export const metadata: Metadata = { title: "My keys | KeyTrack" };

export default function StudentPage() {
  return (
    <StartPage
      role="student"
      title="My keys"
      comingNext="Your key requests will show here."
    />
  );
}
