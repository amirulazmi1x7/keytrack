import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { primaryButton } from "@/components/button-styles";
import { StaffHeader } from "@/components/staff-header";
import { StatCard } from "@/components/stat-card";
import { requireRole } from "@/lib/auth";
import {
  getOpenRequests,
  getSparesOut,
  getWorkerDesks,
} from "@/lib/desk-data";
import { loanState } from "@/lib/desk-home";
import { pickCurrentDesk } from "@/lib/desks";
import { DeskSwitcher } from "./desk-switcher";
import { ReadyList, RequestTable, SpareList } from "./home-lists";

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

  const [requests, spares] = await Promise.all([
    getOpenRequests(desk.id),
    getSparesOut(desk.id),
  ]);
  const now = new Date().toISOString();
  const ready = requests.filter((r) => r.status === "ready_for_pickup");
  const overdue = spares.filter((s) => loanState(s, now) === "Overdue").length;

  return (
    <>
      <StaffHeader
        title={`${desk.name} Front Desk`}
        subtitle={`Hi ${firstName}. Here is what is happening with keys at your desk.`}
      >
        <div className="flex flex-wrap items-center gap-3">
          {desks.length > 1 && <DeskSwitcher desks={desks} current={desk} />}
          <Link href="/desk/new" className={primaryButton}>
            New key request
          </Link>
        </div>
      </StaffHeader>
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard value={requests.length} label="Open requests" />
        <StatCard value={ready.length} label="Ready for pickup" />
        <StatCard
          value={spares.length}
          label="Spare keys out"
          warning={overdue ? `${overdue} overdue` : undefined}
        />
      </div>
      <div className="flex flex-1 flex-col gap-4 xl:flex-row">
        <RequestTable
          requests={requests}
          now={now}
          showHall={desk.halls.length > 1}
        />
        <div className="flex flex-col gap-4 xl:w-80">
          <ReadyList requests={ready} now={now} />
          <SpareList loans={spares} now={now} />
        </div>
      </div>
    </>
  );
}
