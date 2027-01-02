import type { Metadata } from "next";
import { Suspense } from "react";
import { FrostedCard } from "@/components/frosted-card";
import { StaffHeader } from "@/components/staff-header";
import { StatCard } from "@/components/stat-card";
import { requireRole } from "@/lib/auth";
import { getDeskCounts, getWorkerDesks } from "@/lib/desk-data";
import { pickCurrentDesk } from "@/lib/desks";
import { DeskSwitcher } from "./desk-switcher";

export const metadata: Metadata = { title: "Front desk | KeyTrack" };

export default function DeskPage() {
  return (
    <Suspense fallback={<p className="text-ink-soft">Loading…</p>}>
      <DeskHome />
    </Suspense>
  );
}

async function DeskHome() {
  const user = await requireRole("desk");
  const firstName = user.name.split(" ")[0];
  const { desks, currentDeskId } = await getWorkerDesks(user.id);
  const desk = pickCurrentDesk(desks, currentDeskId);

  if (!desk) {
    return (
      <StaffHeader
        title="Front Desk"
        subtitle={`Hi ${firstName}. You are not assigned to a desk yet. Ask an admin to add you.`}
      />
    );
  }

  const counts = await getDeskCounts(desk.id);
  return (
    <>
      <StaffHeader
        title={`${desk.name} Front Desk`}
        subtitle={`Hi ${firstName}. Here is what is happening with keys at your desk.`}
      >
        {desks.length > 1 && <DeskSwitcher desks={desks} current={desk} />}
      </StaffHeader>
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard value={counts.openRequests} label="Open requests" />
        <StatCard value={counts.readyForPickup} label="Ready for pickup" />
        <StatCard
          value={counts.sparesOut}
          label="Spare keys out"
          warning={
            counts.sparesOverdue ? `${counts.sparesOverdue} overdue` : undefined
          }
        />
      </div>
      <FrostedCard className="flex-1 py-5">
        <h2 className="text-lg font-bold">Requests</h2>
        <p className="mt-1 text-sm text-ink-soft">
          The list of requests will show here. It is not built yet.
        </p>
      </FrostedCard>
    </>
  );
}
