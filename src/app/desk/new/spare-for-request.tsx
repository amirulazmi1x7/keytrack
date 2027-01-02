import { Notice } from "@/components/notice";
import {
  spareStatus,
  type KeySituation,
  type RequestIssue,
} from "@/lib/key-situation";

type Props = {
  name: string;
  issue: RequestIssue;
  situation: KeySituation;
  /** Adding this key to the room's request makes it one if the spare is missing. */
  becomesEmergency: boolean;
  lend: boolean;
  onLend: (lend: boolean) => void;
};

/** Step 3 for a lost or broken key: lend the student's own spare, or say why not. */
export function SpareForRequest({
  name,
  issue,
  situation,
  becomesEmergency,
  lend,
  onLend,
}: Props) {
  const number = situation.spare?.number;
  const until =
    issue === "broken" ? "Repaired key is picked up" : "New key is picked up";

  switch (spareStatus(situation)) {
    case "missing":
      return becomesEmergency ? (
        <Notice
          kind="warning"
          title={`${name}’s spare key is missing too, so this becomes an emergency`}
        >
          <p>
            The request moves to the top of the key shop’s queue. A roommate’s
            spare cannot be lent.
          </p>
        </Notice>
      ) : (
        <Notice kind="warning" title={`${name}’s spare key is missing`}>
          <p>A roommate’s spare cannot be lent, even if it is at the desk.</p>
        </Notice>
      );
    case "none":
      return (
        <Notice kind="warning" title="No spare key on record for this student">
          <p>You can still send the request. An admin can check the room.</p>
        </Notice>
      );
    case "out":
      return (
        <p className="rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink-soft">
          <span className="block font-bold text-ink">
            {name} already has spare #{number}
          </span>
          They keep it until the{" "}
          {issue === "broken" ? "repaired key" : "new key"} is picked up.
        </p>
      );
    case "ready":
      return (
        <div className="flex flex-wrap items-end gap-x-4 gap-y-3 text-sm">
          <label className="flex min-h-10 cursor-pointer items-center gap-2.5 font-medium">
            <input
              type="checkbox"
              checked={lend}
              onChange={(event) => onLend(event.target.checked)}
              className="size-4.5 accent-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            />
            Lend a spare key now
          </label>
          {lend && (
            <dl className="flex min-w-0 flex-1 basis-80 gap-4">
              <Fact label={`${name}’s spare key`}>Spare #{number}</Fact>
              <Fact label="Return when">{until}</Fact>
            </dl>
          )}
        </div>
      );
  }
}

/** A value the worker can read but not change. */
export function Fact({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0 flex-1">
      <dt className="font-medium text-ink-soft">{label}</dt>
      <dd className="mt-1.5 flex min-h-10 items-center rounded-lg bg-line/50 px-3 py-2">
        {children}
      </dd>
    </div>
  );
}
