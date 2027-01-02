"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { secondaryButton } from "@/components/button-styles";
import { FrostedCard } from "@/components/frosted-card";
import { ListCell, ListRow, ListTable } from "@/components/list-table";
import { Tag } from "@/components/tag";
import {
  arrangeQueue,
  QUEUE_TAGS,
  reasonText,
  SORTS,
  waitingText,
  type QueueRequest,
  type QueueView,
  type Sort,
} from "@/lib/queue";
import { dateText } from "@/lib/times";

const EVERYTHING: QueueView = { search: "", hall: "", sort: "waiting" };
const field =
  "h-10 rounded-lg border border-line-strong bg-white text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

type Props = { requests: QueueRequest[]; now: string };

export function Queue({ requests, now }: Props) {
  const [view, setView] = useState(EVERYTHING);
  const search = useRef<HTMLInputElement>(null);
  const shown = arrangeQueue(requests, view);
  // The chosen hall stays in the list even after its last request is done.
  const halls = [
    ...new Set([...requests.map(({ hall }) => hall), view.hall]),
  ].filter(Boolean);

  return (
    <FrostedCard labelledBy="queue-title" className="flex-1 py-5">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="queue-title" className="mr-auto text-lg font-bold">
          Requests
        </h2>
        <div className="relative max-sm:w-full">
          <Image
            src="/icons/search.svg"
            alt=""
            width={16}
            height={16}
            className="pointer-events-none absolute top-3 left-3"
          />
          <input
            ref={search}
            type="search"
            aria-label="Search room or request number"
            placeholder="Search room or request #"
            value={view.search}
            maxLength={100}
            autoComplete="off"
            onChange={(event) =>
              setView({ ...view, search: event.target.value })
            }
            className={`${field} w-full pr-3 pl-9 placeholder:text-ink-muted sm:w-60`}
          />
        </div>
        <label className="flex items-center gap-2 text-sm font-medium text-ink-soft">
          Hall
          <select
            value={view.hall}
            onChange={(event) => setView({ ...view, hall: event.target.value })}
            className={`${field} px-2 text-ink`}
          >
            <option value="">All</option>
            {halls.toSorted().map((hall) => (
              <option key={hall}>{hall}</option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm font-medium text-ink-soft">
          Sort
          <select
            value={view.sort}
            onChange={(event) =>
              setView({ ...view, sort: event.target.value as Sort })
            }
            className={`${field} px-2 text-ink`}
          >
            {Object.entries(SORTS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {requests.length === 0 ? (
        <p className="mt-4 text-sm text-ink-soft">No open requests.</p>
      ) : shown.length === 0 ? (
        <div className="mt-4 text-sm text-ink-soft">
          <p>No requests match.</p>
          <button
            type="button"
            onClick={() => {
              setView({ ...EVERYTHING, sort: view.sort });
              search.current?.focus();
            }}
            className={`mt-2 ${secondaryButton}`}
          >
            Show all
          </button>
        </div>
      ) : (
        <ListTable
          columns={["Room", "From desk", "Sent", "Waiting", "Status", "Reason"]}
        >
          {shown.map((request) => {
            const tag = QUEUE_TAGS[request.status];
            return (
              <ListRow
                key={request.code}
                heading={`${request.hall} ${request.room}`}
              >
                <ListCell className="text-ink-soft max-md:hidden">
                  {request.desk}
                </ListCell>
                <ListCell className="whitespace-nowrap text-ink-soft max-md:hidden">
                  {dateText(request.createdAt)}
                </ListCell>
                <ListCell className="font-bold whitespace-nowrap">
                  {waitingText(request.createdAt, now)}
                </ListCell>
                <ListCell>
                  <span className="flex flex-wrap gap-1.5">
                    <Tag color={tag.color}>{tag.label}</Tag>
                    {request.emergency && <Tag color="solid">Emergency</Tag>}
                  </span>
                </ListCell>
                <ListCell className="max-md:basis-full">
                  {reasonText(request)}
                  <span className="block text-xs text-ink-muted">
                    #{request.code}
                  </span>
                </ListCell>
              </ListRow>
            );
          })}
        </ListTable>
      )}
      <p role="status" className="mt-3 text-right text-xs text-ink-soft">
        Showing {shown.length} of {requests.length}
      </p>
    </FrostedCard>
  );
}
