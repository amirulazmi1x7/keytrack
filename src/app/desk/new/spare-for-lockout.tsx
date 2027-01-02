import Image from "next/image";
import { primaryButton, secondaryButton } from "@/components/button-styles";
import { Notice } from "@/components/notice";
import {
  checkedInText,
  keepsUntilPickup,
  loanCostText,
  spareStatus,
  untilText,
  type KeySituation,
  type ReturnOutcome,
  type Settings,
} from "@/lib/key-situation";
import { dateText, dayTimeText } from "@/lib/times";
import { Fact } from "./spare-for-request";

/** What the worker just did to the spare here, so it can be undone. */
export type SpareChange =
  | { kind: "returned"; spare: number; loanId: string; outcome: ReturnOutcome }
  | { kind: "missing" };

type Props = {
  name: string;
  situation: KeySituation;
  settings: Settings;
  returnBy: string;
  change: SpareChange | null;
  onReturned: () => void;
  onMissing: () => void;
  onUndo: () => void;
  onReportLost: () => void;
};

/** Step 3 when the student is locked out: the loan, or why there is none. */
export function SpareForLockout({
  name,
  situation,
  settings,
  returnBy,
  change,
  onReturned,
  onMissing,
  onUndo,
  onReportLost,
}: Props) {
  const number = situation.spare?.number;
  const keyReported =
    situation.ownKeyMissing && situation.roomRequest !== null;

  switch (spareStatus(situation)) {
    case "ready": {
      const until = keepsUntilPickup(situation);
      const cost = loanCostText(situation.lockoutLoans, settings);
      return (
        <>
          {change?.kind === "returned" && (
            <CheckedIn name={name} change={change} onUndo={onUndo} />
          )}
          <dl className="flex flex-wrap gap-4 text-sm">
            <Fact label={`${name}’s spare key`}>Spare #{number}</Fact>
            {until ? (
              <Fact label="Return when">{until}</Fact>
            ) : (
              <Fact label="Return by">
                {returnBy} ({settings.loanHours} hours)
              </Fact>
            )}
          </dl>
          {!until && (
            <div className="rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink-soft">
              <p className="font-bold text-ink">{cost.title}</p>
              <p>{cost.text}</p>
            </div>
          )}
        </>
      );
    }
    case "out": {
      const { lentAt = "", dueAt = null } = situation.loan ?? {};
      return (
        <Notice kind="warning" title={`${name} already has a spare key`}>
          <p>
            Spare #{number} · Lent {dateText(lentAt)} ·{" "}
            {dueAt
              ? `Due ${dayTimeText(dueAt)}`
              : `Kept ${untilText(keepsUntilPickup(situation))}`}
            . Students can only borrow their own spare key, so ask where it is.
          </p>
          {keyReported && (
            <p>
              Their own key is already reported lost. If you mark this one
              missing, the request becomes an emergency.
            </p>
          )}
          <Buttons>
            <button type="button" onClick={onReturned} className={primaryButton}>
              They returned it
            </button>
            <button
              type="button"
              onClick={onMissing}
              className={secondaryButton}
            >
              It is missing
            </button>
          </Buttons>
        </Notice>
      );
    }
    case "missing":
      return (
        <Notice
          kind="warning"
          title={
            change?.kind === "missing"
              ? `Spare #${number} marked missing`
              : `${name}’s spare key is missing`
          }
        >
          <p>
            {name} has no other spare key to borrow.{" "}
            {keyReported
              ? "Their own key is already reported lost, so their request is an emergency."
              : "If their own key is lost too, report a lost key."}
          </p>
          <Buttons>
            {!keyReported && (
              <button
                type="button"
                onClick={onReportLost}
                className={primaryButton}
              >
                Report a lost key
              </button>
            )}
            {change?.kind === "missing" && (
              <button
                type="button"
                onClick={onUndo}
                className={secondaryButton}
              >
                Undo
              </button>
            )}
          </Buttons>
        </Notice>
      );
    case "none":
      return (
        <Notice kind="warning" title="No spare key on record for this student">
          <p>
            Ask their House Fellow to let them in. An admin can check the room.
          </p>
        </Notice>
      );
  }
}

function CheckedIn({
  name,
  change,
  onUndo,
}: {
  name: string;
  change: Extract<SpareChange, { kind: "returned" }>;
  onUndo: () => void;
}) {
  // The database refuses to undo a check in that changed a lock change request.
  const canUndo =
    change.outcome === "returned" || change.outcome === "lock_already_changed";
  return (
    <div
      role="status"
      className="rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink-soft"
    >
      <p className="flex items-center gap-2 font-bold text-ink">
        <Image src="/icons/done.svg" alt="" width={16} height={16} />
        Spare #{change.spare} checked in
      </p>
      <p className="mt-1">{checkedInText(change.outcome, name)}</p>
      {canUndo && (
        <button
          type="button"
          onClick={onUndo}
          className={`mt-2 ${secondaryButton}`}
        >
          Undo
        </button>
      )}
    </div>
  );
}

function Buttons({ children }: { children: React.ReactNode }) {
  return <div className="mt-2 flex flex-wrap gap-2 empty:hidden">{children}</div>;
}
