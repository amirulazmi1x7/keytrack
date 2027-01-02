"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { primaryButton, secondaryButton } from "@/components/button-styles";
import { ChoiceRow } from "@/components/choice-row";
import { Confirmation } from "@/components/confirmation";
import { Notice } from "@/components/notice";
import { Step } from "@/components/step";
import {
  errorText,
  NOT_LENT,
  NOT_SAVED,
  NOT_SENT,
  type DeskError,
  type ErrorText,
} from "@/lib/desk-errors";
import {
  addedText,
  addTips,
  BROKEN_REASONS,
  firstName,
  keepsUntilPickup,
  lentText,
  lockoutTips,
  noLoanTips,
  NOTE_LENGTH,
  openRequestTips,
  planFor,
  sentText,
  spareStatus,
  tipsFor,
  type BrokenReason,
  type KeySituation,
  type Issue,
  type RequestIssue,
  type SentText,
  type Settings,
} from "@/lib/key-situation";
import type { FoundStudent } from "@/lib/student-search";
import { dayTimeText, hoursFrom, timeText } from "@/lib/times";
import {
  addLostKey,
  lendSpare,
  loadKeys,
  markSpareFound,
  markSpareMissing,
  returnSpare,
  sendRequest,
  undoReturnSpare,
} from "./actions";
import { ChosenStudent } from "./chosen-student";
import { Columns } from "./columns";
import { EmergencySwitch } from "./emergency-switch";
import {
  AlreadyReported,
  OpenRequestNotice,
  RoomRequestNotice,
} from "./open-request-notice";
import { SpareForLockout, type SpareChange } from "./spare-for-lockout";
import { SpareForRequest } from "./spare-for-request";

const ISSUES: { value: Issue; label: string }[] = [
  { value: "lost", label: "Lost key" },
  { value: "broken", label: "Broken key" },
  { value: "lockout", label: "Locked out" },
];
const REASONS = Object.entries(BROKEN_REASONS).map(([value, label]) => ({
  value: value as BrokenReason,
  label,
}));

type Props = {
  student: FoundStudent;
  settings: Settings;
  onChange: () => void;
  onFinished: () => void;
};

export function RequestForm({ student, settings, onChange, onFinished }: Props) {
  const name = firstName(student.name);
  const [keys, setKeys] = useState<KeySituation | "loading" | "failed">("loading");
  // A preview. The database sets the real time when the spare is lent.
  const [returnBy, setReturnBy] = useState("");
  const [issue, setIssue] = useState<Issue | null>(null);
  const [reason, setReason] = useState<BrokenReason | null>(null);
  const [reasonMissing, setReasonMissing] = useState(false);
  // Empty until the worker touches it, so the suggestion can still change.
  const [emergencyChoice, setEmergencyChoice] = useState<boolean | null>(null);
  const [lend, setLend] = useState(true);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<ErrorText | null>(null);
  const [sent, setSent] = useState<(SentText & { subtitle: string }) | null>(null);
  // Their open request is shown first, until the worker says it is something else.
  const [somethingElse, setSomethingElse] = useState(false);
  const [change, setChange] = useState<SpareChange | null>(null);
  const spareArea = useRef<HTMLDivElement>(null);
  const reasons = useRef<HTMLDivElement>(null);
  const message = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  const load = useCallback(
    () =>
      loadKeys(student.id).then(
        (found) => {
          setKeys(found ?? "failed");
          setReturnBy(
            dayTimeText(hoursFrom(new Date().toISOString(), settings.loanHours)),
          );
        },
        () => setKeys("failed"),
      ),
    [student.id, settings.loanHours],
  );
  useEffect(() => {
    load();
  }, [load]);

  // The message is at the top, which may be off the screen on a phone.
  useEffect(() => {
    if (problem || reasonMissing) {
      message.current?.scrollIntoView({ block: "nearest" });
    }
  }, [problem, reasonMissing]);

  const room = `${student.hall} ${student.room}`;
  const situation = typeof keys === "string" ? null : keys;
  const spare = situation && spareStatus(situation);
  const lendNow = spare === "ready" && lend;
  const untilPickup = situation && keepsUntilPickup(situation);
  const hasSpare = lendNow || spare === "out";
  const suggested = spare === "missing";
  const plan = situation && issue ? planFor(issue, situation) : "new";
  const emergency =
    issue === "lost" &&
    (plan === "add" ? suggested : (emergencyChoice ?? suggested));
  const ownRequest = situation?.ownRequests[0];
  const stopped = ownRequest !== undefined && !somethingElse;

  async function save() {
    if (!situation || !issue || busy.current) return;
    if (issue === "broken" && !reason) {
      setProblem(null);
      setReasonMissing(true);
      return;
    }
    // A second click can arrive before the button is drawn as off.
    busy.current = true;
    setSending(true);
    try {
      const refused =
        issue === "lockout"
          ? await lendForLockout(situation.spare?.number ?? 0)
          : plan === "add"
            ? await add(situation)
            : await send(issue, situation);
      setProblem(refused && errorText(refused));
      // Something changed since the page was opened, so look again.
      if (refused) await load();
    } catch {
      setProblem(issue === "lockout" ? NOT_LENT : NOT_SENT);
    }
    busy.current = false;
    setSending(false);
  }

  /** Each of these shows the confirmation, or returns why it was refused. */
  async function send(issue: RequestIssue, situation: KeySituation) {
    const result = await sendRequest({
      studentId: student.id,
      issue,
      reason: issue === "broken" ? reason : null,
      emergency,
      note,
      lendSpare: lendNow,
    });
    if (!result.ok) return result.error;
    const { code, created_at } = result.data;
    setSent({
      ...sentText({
        issue,
        emergency,
        student: student.name,
        room,
        spare: hasSpare ? (situation.spare?.number ?? null) : null,
        lentNow: lendNow,
      }),
      subtitle: `#${code} · ${room} · ${timeText(created_at)}`,
    });
    return null;
  }

  async function add(situation: KeySituation) {
    const result = await addLostKey({
      studentId: student.id,
      note,
      lendSpare: lendNow,
    });
    if (!result.ok) return result.error;
    setSent({
      ...addedText({
        emergency,
        student: student.name,
        room,
        spare: hasSpare ? (situation.spare?.number ?? null) : null,
        lentNow: lendNow,
      }),
      subtitle: `#${result.data.code} · ${room} · ${timeText(new Date().toISOString())}`,
    });
    return null;
  }

  /** Checks a spare in, marks it missing, or takes either back. */
  async function changeSpare(action: () => Promise<DeskError | null>) {
    if (busy.current) return;
    busy.current = true;
    setSending(true);
    try {
      const refused = await action();
      setProblem(refused && errorText(refused));
      await load();
      // The button that was pressed is gone now.
      spareArea.current?.focus();
    } catch {
      setProblem(NOT_SAVED);
    }
    busy.current = false;
    setSending(false);
  }

  const spareActions = {
    onReturned: () =>
      changeSpare(async () => {
        const { loan, spare } = situation ?? {};
        if (!loan || !spare) return null;
        const result = await returnSpare(loan.id);
        if (!result.ok) return result.error;
        setChange({
          kind: "returned",
          spare: spare.number,
          loanId: loan.id,
          outcome: result.data,
        });
        return null;
      }),
    onMissing: () =>
      changeSpare(async () => {
        const result = await markSpareMissing(student.id);
        if (!result.ok) return result.error;
        setChange({ kind: "missing" });
        return null;
      }),
    onUndo: () =>
      changeSpare(async () => {
        if (!change) return null;
        const result =
          change.kind === "returned"
            ? await undoReturnSpare(change.loanId)
            : await markSpareFound(student.id);
        setChange(null);
        return result.ok ? null : result.error;
      }),
  };

  async function lendForLockout(number: number) {
    const result = await lendSpare(student.id);
    if (!result.ok) return result.error;
    const { lent_at, due_at } = result.data;
    setSent({
      ...lentText({
        student: student.name,
        spare: number,
        returnBy: due_at && dayTimeText(due_at),
        until: untilPickup,
      }),
      subtitle: `Spare key #${number} · ${room} · ${timeText(lent_at)}`,
    });
    return null;
  }

  function buttonText(): string {
    if (sending) return issue === "lockout" ? "Saving…" : "Sending…";
    if (problem === NOT_SENT || problem === NOT_LENT) return "Try again";
    if (issue === "lockout") return "Lend spare key";
    if (issue === "broken") return "Ask key shop to pick it up";
    if (plan === "add") return emergency ? "Add as emergency" : "Add lost key";
    return emergency ? "Send as emergency" : "Send to key shop";
  }

  function tips(): string[] {
    if (ownRequest && (stopped || plan === "reported")) {
      return openRequestTips(ownRequest);
    }
    if (!situation || !spare || !issue) {
      return [
        "Check the room and ID number, not only the name.",
        "Never lend a key until you know who they are.",
      ];
    }
    if (plan !== "new") return addTips(emergency);
    if (issue !== "lockout") {
      return tipsFor(issue, { settings, emergency, hasSpare });
    }
    if (spare === "ready" && untilPickup) {
      return ownRequest
        ? openRequestTips(ownRequest)
        : ["Return the spare key when they pick up the new one."];
    }
    return spare === "ready"
      ? lockoutTips(returnBy, situation.lockoutLoans, settings)
      : noLoanTips(spare, situation.spare?.number, settings);
  }

  return (
    <Columns
      tipTitle={issue || stopped ? "Tell the student" : "Check who it is"}
      tips={tips()}
    >
      <div ref={message} className="empty:hidden">
        {reasonMissing && (
          <Notice kind="error" title="One thing is missing">
            <button
              type="button"
              onClick={() => reasons.current?.querySelector("input")?.focus()}
              className="text-left font-semibold text-brand underline focus-visible:outline-2 focus-visible:outline-brand"
            >
              Choose what is wrong with the key
            </button>
          </Notice>
        )}
        {problem && (
          <Notice kind="error" title={problem.title}>
            <p className="text-ink-soft">{problem.text}</p>
          </Notice>
        )}
      </div>
      <Step number={1} title="Find the student" />
      <ChosenStudent student={student} onChange={onChange} disabled={sending} />
      <hr className="border-line" />

      {keys === "loading" && (
        <p role="status" className="text-sm font-medium text-ink-soft">
          Checking {name}’s keys…
        </p>
      )}
      {keys === "failed" && (
        <Notice kind="error" title={`We couldn’t load ${name}’s keys`}>
          <p className="text-ink-soft">Check your connection and try again.</p>
          <button
            type="button"
            onClick={() => {
              setKeys("loading");
              load();
            }}
            className={`mt-2 ${secondaryButton}`}
          >
            Try again
          </button>
        </Notice>
      )}
      {stopped && (
        <OpenRequestNotice
          name={name}
          requests={situation?.ownRequests ?? []}
          onSomethingElse={() => setSomethingElse(true)}
        />
      )}
      {situation && !stopped && (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
          className="flex flex-1 flex-col"
        >
          <fieldset
            disabled={sending}
            className="flex min-w-0 flex-1 flex-col gap-3.5"
          >
            <Step number={2} title="What happened?" id="issue-question" />
            <ChoiceRow
              name="issue"
              labelledBy="issue-question"
              options={ISSUES}
              value={issue}
              onChange={(value) => {
                setIssue(value);
                setReasonMissing(false);
                setProblem(null);
              }}
            />
            {situation.roomRequest && plan === "add" && (
              <RoomRequestNotice
                name={name}
                room={room}
                request={situation.roomRequest}
              />
            )}
            {issue === "lost" && plan === "new" && (
              <EmergencySwitch
                on={emergency}
                suggestedFor={suggested ? name : null}
                onChange={setEmergencyChoice}
              />
            )}
            {issue === "broken" && plan === "new" && (
              <div ref={reasons} className="flex flex-col gap-1.5">
                <p
                  id="reason-question"
                  className="text-sm font-medium text-ink-soft"
                >
                  What is wrong with it?
                </p>
                <ChoiceRow
                  name="reason"
                  labelledBy="reason-question"
                  options={REASONS}
                  value={reason}
                  onChange={(value) => {
                    setReason(value);
                    setReasonMissing(false);
                  }}
                  errorId={reasonMissing ? "reason-error" : undefined}
                />
                {reasonMissing ? (
                  <p
                    id="reason-error"
                    className="flex items-center gap-1.5 text-sm font-medium text-brand"
                  >
                    <Image
                      src="/icons/alert.svg"
                      alt=""
                      width={14}
                      height={14}
                    />
                    Choose what is wrong with the key.
                  </p>
                ) : (
                  <p className="mt-1 rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink-soft">
                    Keep the broken key at the desk. The key shop will be asked
                    to pick it up.
                  </p>
                )}
              </div>
            )}
            {plan === "reported" && issue !== "lockout" && issue && (
              <AlreadyReported issue={issue} />
            )}
            <hr className="border-line" />
            <Step
              number={3}
              title="Spare key"
              waiting={!issue || plan === "reported"}
            />
            {issue === "lockout" && (
              <div
                ref={spareArea}
                tabIndex={-1}
                className="flex flex-col gap-3.5 outline-none"
              >
                <SpareForLockout
                  name={name}
                  situation={situation}
                  settings={settings}
                  returnBy={returnBy}
                  change={change}
                  {...spareActions}
                  onReportLost={() => {
                    setChange(null);
                    setIssue("lost");
                  }}
                />
              </div>
            )}
            {issue && issue !== "lockout" && plan !== "reported" && (
              <>
                <SpareForRequest
                  name={name}
                  issue={issue}
                  situation={situation}
                  becomesEmergency={plan === "add"}
                  lend={lend}
                  onLend={setLend}
                />
                <label className="flex flex-col gap-1.5 text-sm font-medium text-ink-soft">
                  Notes for the key shop (optional)
                  <textarea
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    maxLength={NOTE_LENGTH}
                    rows={2}
                    className="w-full rounded-lg border border-line-strong bg-white px-3 py-2.5 font-normal text-ink focus-visible:outline-2 focus-visible:outline-brand"
                  />
                </label>
              </>
            )}
            {!issue && (
              <p className="text-sm text-ink-muted">
                Choose what happened to continue.
              </p>
            )}
            <div className="mt-auto flex flex-wrap justify-end gap-2.5 pt-2">
              <Link href="/desk" className={secondaryButton}>
                Cancel
              </Link>
              {issue && plan !== "reported" && (
                <button
                  type="submit"
                  disabled={issue === "lockout" && spare !== "ready"}
                  className={primaryButton}
                >
                  {buttonText()}
                </button>
              )}
            </div>
          </fieldset>
        </form>
      )}
      {sent && <Confirmation {...sent} onAnother={onFinished} />}
    </Columns>
  );
}
