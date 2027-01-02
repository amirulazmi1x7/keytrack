import type { Metadata } from "next";
import { Suspense } from "react";
import { StaffHeader } from "@/components/staff-header";
import { StatCard } from "@/components/stat-card";
import { requireRole } from "@/lib/auth";
import { countQueue } from "@/lib/queue";
import { getQueue } from "@/lib/queue-data";
import { Queue } from "./queue";

export const metadata: Metadata = { title: "Key shop queue | KeyTrack" };

export default function KeyShopPage() {
  return (
    <Suspense fallback={<p className="text-ink-soft">Loading…</p>}>
      <KeyShopQueue />
    </Suspense>
  );
}

async function KeyShopQueue() {
  const user = await requireRole("key_shop");
  const now = new Date().toISOString();
  const { requests, doneThisWeek } = await getQueue(now);
  const counts = countQueue(requests);
  const open = `${requests.length} open request${requests.length === 1 ? "" : "s"}`;

  return (
    <>
      <StaffHeader
        title="Key Shop Queue"
        subtitle={`Hi ${user.name.split(" ")[0]}. ${open}, emergencies first.`}
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard value={counts.fresh} label="New, not scheduled" />
        <StatCard value={counts.scheduled} label="Scheduled" />
        <StatCard value={counts.toInstall} label="Ready to install" />
        <StatCard value={doneThisWeek} label="Done this week" />
      </div>
      <Queue requests={requests} now={now} />
    </>
  );
}
