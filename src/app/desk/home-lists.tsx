import { FrostedCard } from "@/components/frosted-card";
import { ListCell, ListRow, ListTable } from "@/components/list-table";
import { Tag } from "@/components/tag";
import {
  loanState,
  loanText,
  shortName,
  STATUS_TAGS,
  tellStudent,
  type HomeLoan,
  type HomeRequest,
} from "@/lib/desk-home";
import { updatedText } from "@/lib/times";

type TableProps = {
  requests: HomeRequest[];
  now: string;
  /** For a desk that serves several halls. */
  showHall: boolean;
};

/** Every open request. */
export function RequestTable({ requests, now, showHall }: TableProps) {
  return (
    <FrostedCard labelledBy="requests-title" className="min-w-0 flex-1 py-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id="requests-title" className="text-lg font-bold">
          Requests
        </h2>
        <p className="text-xs font-medium text-ink-soft">
          Emergencies first, then what the desk needs to do
        </p>
      </div>
      {requests.length === 0 ? (
        <p className="mt-3 text-sm text-ink-soft">No open requests.</p>
      ) : (
        <ListTable
          columns={[
            showHall ? "Hall and room" : "Room",
            "Student",
            "Status",
            "Updated",
            "What to tell the student",
          ]}
        >
          {requests.map((request) => {
            const tag = STATUS_TAGS[request.status];
            return (
              <ListRow
                key={request.code}
                heading={
                  showHall ? `${request.hall} ${request.room}` : request.room
                }
              >
                <ListCell className="whitespace-nowrap">
                  {shortName(request.student)}
                </ListCell>
                <ListCell>
                  <span className="flex flex-wrap gap-1.5">
                    <Tag color={tag.color}>{tag.label}</Tag>
                    {request.emergency && <Tag color="solid">Emergency</Tag>}
                  </span>
                </ListCell>
                <ListCell className="whitespace-nowrap">
                  {updatedText(request.since, now)}
                </ListCell>
                <ListCell className="text-ink-soft max-md:basis-full">
                  {tellStudent(request)}
                </ListCell>
              </ListRow>
            );
          })}
        </ListTable>
      )}
    </FrostedCard>
  );
}

export function ReadyList({
  requests,
  now,
}: {
  requests: HomeRequest[];
  now: string;
}) {
  return (
    <FrostedCard labelledBy="ready-title" className="py-4">
      <h2 id="ready-title" className="font-bold">
        Ready for pickup
      </h2>
      {requests.length === 0 ? (
        <p className="mt-2 text-sm text-ink-soft">Nothing to hand out.</p>
      ) : (
        <ul className="mt-2 space-y-2">
          {requests.map((request) => (
            <li
              key={request.code}
              className="rounded-lg bg-white/60 px-3 py-2.5 text-sm"
            >
              <p className="font-bold">
                {request.hall} {request.room}
              </p>
              <p className="text-xs text-ink-soft">
                {shortName(request.student)} · ready since{" "}
                {updatedText(request.since, now)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </FrostedCard>
  );
}

export function SpareList({ loans, now }: { loans: HomeLoan[]; now: string }) {
  return (
    <FrostedCard labelledBy="spares-title" className="flex-1 py-4">
      <h2 id="spares-title" className="font-bold">
        Spare keys
      </h2>
      {loans.length === 0 ? (
        <p className="mt-2 text-sm text-ink-soft">No spare keys are out.</p>
      ) : (
        <ul className="mt-2 space-y-3">
          {loans.map((loan) => {
            const state = loanState(loan, now);
            return (
              <li key={loan.id} className="flex items-center gap-2 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-bold">
                    {loan.hall} {loan.room}
                  </p>
                  <p className="text-xs text-ink-soft">{loanText(loan)}</p>
                </div>
                <Tag color={state === "Active" ? "gray" : "red"}>{state}</Tag>
              </li>
            );
          })}
        </ul>
      )}
    </FrostedCard>
  );
}
