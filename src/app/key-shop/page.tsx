import type { Metadata } from "next";
import { StaffStartPage } from "@/components/staff-start-page";

export const metadata: Metadata = { title: "Key shop | KeyTrack" };

export default function KeyShopPage() {
  return (
    <StaffStartPage
      role="key_shop"
      title="Key shop"
      comingNext="The request queue will show here."
    />
  );
}
