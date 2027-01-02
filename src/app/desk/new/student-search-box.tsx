"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Desk } from "@/lib/desks";
import {
  countText,
  placeText,
  readSearch,
  roomText,
  type FoundStudent,
} from "@/lib/student-search";
import { searchStudents } from "./actions";

const TYPING_PAUSE_MS = 300;

type State =
  | { step: "idle" | "too-short" | "searching" | "failed" }
  | { step: "done"; text: string; students: FoundStudent[]; total: number };

type Props = {
  desk: Desk;
  /** True after "Change", to put the cursor back in the box. */
  focusInput: boolean;
  onChoose: (student: FoundStudent) => void;
  /** Tells the page whether the space below the box is in use. */
  onResults: (shown: boolean) => void;
};

export function StudentSearchBox({
  desk,
  focusInput,
  onChoose,
  onResults,
}: Props) {
  const [text, setText] = useState("");
  const [state, setState] = useState<State>({ step: "idle" });
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef(0);

  useEffect(() => {
    if (focusInput) input.current?.focus();
  }, [focusInput]);
  useEffect(() => () => clearTimeout(timer.current), []);

  function show(next: State) {
    setState(next);
    onResults(next.step !== "idle" && next.step !== "too-short");
  }

  async function search(typed: string) {
    clearTimeout(timer.current);
    // A slow answer to an older search must not replace a newer one.
    const turn = ++latest.current;
    const wanted = typed.trim();
    if (!readSearch(wanted)) {
      show({ step: wanted ? "too-short" : "idle" });
      return;
    }
    show({ step: "searching" });
    try {
      const found = await searchStudents(desk.id, wanted);
      if (turn === latest.current) show({ step: "done", text: wanted, ...found });
    } catch {
      if (turn === latest.current) show({ step: "failed" });
    }
  }

  function onType(typed: string) {
    setText(typed);
    clearTimeout(timer.current);
    latest.current++;
    if (!readSearch(typed)) search(typed);
    else timer.current = setTimeout(() => search(typed), TYPING_PAUSE_MS);
  }

  return (
    <div className="flex flex-col gap-3.5">
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          search(text);
        }}
      >
        <label
          htmlFor="student-search"
          className="text-sm font-medium text-ink-soft"
        >
          Name or student ID
        </label>
        <div className="mt-1.5 flex items-center gap-2.5 rounded-lg border border-line-strong bg-white px-3.5 outline-brand focus-within:border-brand focus-within:outline-1">
          <Image src="/icons/search.svg" alt="" width={18} height={18} />
          <input
            ref={input}
            id="student-search"
            value={text}
            onChange={(event) => onType(event.target.value)}
            maxLength={100}
            autoComplete="off"
            spellCheck={false}
            placeholder={`Search students ${placeText(desk)}`}
            className="h-11 min-w-0 flex-1 bg-transparent text-[0.9375rem] outline-none placeholder:text-ink-muted"
          />
        </div>
      </form>
      <div className="flex flex-col gap-2 empty:hidden">
        <p role="status" className="text-sm font-medium text-ink-soft empty:hidden">
          <StatusText state={state} desk={desk} />
        </p>
        {state.step === "searching" && <LoadingRows />}
        {state.step === "failed" && (
          <button
            type="button"
            onClick={() => search(text)}
            className="h-11 self-start rounded-lg border border-line-strong bg-white px-4 text-sm font-semibold hover:bg-page focus-visible:outline-2 focus-visible:outline-brand"
          >
            Try again
          </button>
        )}
        {state.step === "done" && state.total === 0 && <NoMatch desk={desk} />}
        {state.step === "done" && state.total > 0 && (
          <>
            <ul className="flex flex-col gap-2">
              {state.students.map((student) => (
                <li key={student.id}>
                  <button
                    type="button"
                    onClick={() => onChoose(student)}
                    className="flex w-full items-center gap-3 rounded-lg border border-line bg-white px-3.5 py-3 text-left hover:border-line-strong focus-visible:outline-2 focus-visible:outline-brand"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-[0.9375rem] font-bold">
                        {student.name}
                      </span>{" "}
                      <span className="block text-sm text-ink-soft">
                        {roomText(student, { withHall: desk.halls.length > 1 })}
                      </span>
                    </span>{" "}
                    <span className="text-sm font-semibold text-brand">
                      Choose
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {state.total > state.students.length && (
              <p className="text-sm text-ink-soft">
                Showing the first {state.students.length}. Type more of the name
                to see fewer.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** One line that screen readers announce each time it changes. */
function StatusText({ state, desk }: { state: State; desk: Desk }) {
  switch (state.step) {
    case "idle":
      return null;
    case "too-short":
      return "Type at least 2 letters, or 4 digits of the ID.";
    case "searching":
      return (
        <span className="flex items-center gap-2">
          <Image
            src="/icons/loader.svg"
            alt=""
            width={16}
            height={16}
            className="motion-safe:animate-spin"
          />
          Searching students {placeText(desk)}…
        </span>
      );
    case "failed":
      return "We couldn't search. Check your connection and try again.";
    case "done":
      return countText(state.total, desk, state.text);
  }
}

function NoMatch({ desk }: { desk: Desk }) {
  const place =
    desk.halls.length === 1 ? `${desk.halls[0]} Hall` : "your desk's halls";
  return (
    <div className="rounded-lg border border-line bg-white p-4 text-sm text-ink-soft">
      <p>Try one of these:</p>
      <ul className="mt-2 list-disc space-y-2 pl-5">
        <li>Check the spelling, or search by last name only.</li>
        <li>Type the full student ID instead.</li>
        <li>
          Ask which hall they live in.{" "}
          <span>This search only covers {place}.</span>
        </li>
      </ul>
    </div>
  );
}

function LoadingRows() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-2">
      {["w-27 w-57", "w-24 w-52", "w-31 w-59"].map((widths) => {
        const [name, room] = widths.split(" ");
        return (
          <div
            key={widths}
            className="flex flex-col gap-2 rounded-lg border border-line bg-white px-3.5 py-3"
          >
            <span className={`h-3.5 rounded bg-line ${name}`} />
            <span className={`h-3 rounded bg-line ${room}`} />
          </div>
        );
      })}
    </div>
  );
}
