import { FrostedCard } from "@/components/frosted-card";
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

/** Every open request. On a narrow screen each row becomes a small block. */
export function RequestTable({ requests, now, showHall }: TableProps) {
  const cell = "py-1 align-top md:py-3.5 md:pr-4";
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
        <table
          role="table"
          className="mt-3 w-full text-left text-sm max-md:block"
        >
          <thead role="rowgroup" className="max-md:sr-only">
            <tr
              role="row"
              className="border-b border-line text-xs text-ink-soft uppercase"
            >
              {[
                showHall ? "Hall and room" : "Room",
                "Student",
                "Status",
                "Updated",
                "What to tell the student",
              ].map((title) => (
                <th
                  key={title}
                  role="columnheader"
                  scope="col"
                  className="pr-4 pb-2 font-semibold"
                >
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup" className="max-md:block">
            {requests.map((request) => {
              const tag = STATUS_TAGS[request.status];
              return (
                <tr
                  key={request.code}
                  role="row"
                  className="max-md:flex max-md:flex-wrap max-md:gap-x-3 max-md:border-b max-md:border-line max-md:py-3"
                >
                  <th
                    role="rowheader"
                    scope="row"
                    className={`${cell} text-[0.9375rem] font-bold`}
                  >
                    {showHall && `${request.hall} `}
                    {request.room}
                  </th>
                  <td role="cell" className={`${cell} whitespace-nowrap`}>
                    {shortName(request.student)}
                  </td>
                  <td role="cell" className={cell}>
                    <span className="flex flex-wrap gap-1.5">
                      <Tag color={tag.color}>{tag.label}</Tag>
                      {request.emergency && <Tag color="solid">Emergency</Tag>}
                    </span>
                  </td>
                  <td role="cell" className={`${cell} whitespace-nowrap`}>
                    {updatedText(request.since, now)}
                  </td>
                  <td
                    role="cell"
                    className={`${cell} text-ink-soft max-md:basis-full`}
                  >
                    {tellStudent(request)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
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
