"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { primaryButton, secondaryButton } from "@/components/button-styles";
import { ChoiceRow } from "@/components/choice-row";
import { Confirmation } from "@/components/confirmation";
import { Notice } from "@/components/notice";
import { Step } from "@/components/step";
import { errorText, NOT_SENT, type ErrorText } from "@/lib/desk-errors";
import {
  BROKEN_REASONS,
  firstName,
  NOTE_LENGTH,
  sentText,
  spareStatus,
  tipsFor,
  type BrokenReason,
  type KeySituation,
  type RequestIssue,
  type SentText,
  type Settings,
} from "@/lib/key-situation";
import type { FoundStudent } from "@/lib/student-search";
import { timeText } from "@/lib/times";
import { loadKeys, sendRequest } from "./actions";
import { ChosenStudent } from "./chosen-student";
import { Columns } from "./columns";
import { EmergencySwitch } from "./emergency-switch";
import { SpareForRequest } from "./spare-for-request";

const ISSUES: { value: RequestIssue | "lockout"; label: string; disabled?: boolean }[] = [
  { value: "lost", label: "Lost key" },
  { value: "broken", label: "Broken key" },
  { value: "lockout", label: "Locked out (not built yet)", disabled: true },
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
  const [issue, setIssue] = useState<RequestIssue | null>(null);
  const [reason, setReason] = useState<BrokenReason | null>(null);
  const [reasonMissing, setReasonMissing] = useState(false);
  // Empty until the worker touches it, so the suggestion can still change.
  const [emergencyChoice, setEmergencyChoice] = useState<boolean | null>(null);
  const [lend, setLend] = useState(true);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<ErrorText | null>(null);
  const [sent, setSent] = useState<(SentText & { subtitle: string }) | null>(null);
  const reasons = useRef<HTMLDivElement>(null);
  const message = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  const load = useCallback(
    () =>
      loadKeys(student.id).then(
        (found) => setKeys(found ?? "failed"),
        () => setKeys("failed"),
      ),
    [student.id],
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

  const situation = typeof keys === "string" ? null : keys;
  const spare = situation && spareStatus(situation);
  const lendNow = spare === "ready" && lend;
  const hasSpare = lendNow || spare === "out";
  const suggested = spare === "missing";
  const emergency = issue === "lost" && (emergencyChoice ?? suggested);

  async function send() {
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
      const result = await sendRequest({
        studentId: student.id,
        issue,
        reason: issue === "broken" ? reason : null,
        emergency,
        note,
        lendSpare: lendNow,
      });
      if (result.ok) {
        const room = `${student.hall} ${student.room}`;
        const { code, created_at } = result.data;
        setProblem(null);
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
      } else {
        // Something changed since the page was opened, so look again.
        setProblem(errorText(result.error));
        await load();
      }
    } catch {
      setProblem(NOT_SENT);
    }
    busy.current = false;
    setSending(false);
  }

  return (
    <Columns
      tipTitle={issue ? "Tell the student" : "Check who it is"}
      tips={
        issue
          ? tipsFor(issue, { settings, emergency, hasSpare })
          : [
              "Check the room and ID number, not only the name.",
              "Never lend a key until you know who they are.",
            ]
      }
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
      {situation && (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            send();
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
                if (value === "lockout") return;
                setIssue(value);
                setReasonMissing(false);
                setProblem(null);
              }}
            />
            {issue === "lost" && (
              <EmergencySwitch
                on={emergency}
                suggestedFor={suggested ? name : null}
                onChange={setEmergencyChoice}
              />
            )}
            {issue === "broken" && (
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
            <hr className="border-line" />
            <Step number={3} title="Spare key" waiting={!issue} />
            {issue && (
              <>
                <SpareForRequest
                  name={name}
                  issue={issue}
                  situation={situation}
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
              {issue && (
                <button type="submit" className={primaryButton}>
                  {sending
                    ? "Sending…"
                    : problem === NOT_SENT
                      ? "Try again"
                      : issue === "broken"
                        ? "Ask key shop to pick it up"
                        : emergency
                          ? "Send as emergency"
                          : "Send to key shop"}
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
