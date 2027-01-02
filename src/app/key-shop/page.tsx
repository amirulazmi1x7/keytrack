import type { Metadata } from "next";
import { StartPage } from "@/components/start-page";

export const metadata: Metadata = { title: "Key shop | KeyTrack" };

export default function KeyShopPage() {
  return (
    <StartPage
      role="key_shop"
      title="Key shop"
      comingNext="The request queue will show here."
    />
  );
}
