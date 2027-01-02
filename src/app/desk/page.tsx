import type { Metadata } from "next";
import { StartPage } from "@/components/start-page";

export const metadata: Metadata = { title: "Front desk | KeyTrack" };

export default function DeskPage() {
  return (
    <StartPage
      role="desk"
      title="Front desk"
      comingNext="Key requests and spare keys will show here."
    />
  );
}
