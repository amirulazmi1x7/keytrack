import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import type { Role } from "@/lib/roles";
import { FrostedCard } from "./frosted-card";
import { StaffHeader } from "./staff-header";

type Props = { role: Role; title: string; comingNext: string };

/** A staff role's first page, until its real home screen is built. */
export function StaffStartPage(props: Props) {
  return (
    <Suspense fallback={<p className="text-ink-soft">Loading…</p>}>
      <Content {...props} />
    </Suspense>
  );
}

async function Content({ role, title, comingNext }: Props) {
  const user = await requireRole(role);
  return (
    <>
      <StaffHeader title={title} subtitle={`Hi ${user.name.split(" ")[0]}.`} />
      <FrostedCard className="py-5">
        <p className="text-ink-soft">{comingNext}</p>
      </FrostedCard>
    </>
  );
}
