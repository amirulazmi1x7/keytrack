"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Step } from "@/components/step";
import type { Desk } from "@/lib/desks";
import type { Settings } from "@/lib/key-situation";
import type { FoundStudent } from "@/lib/student-search";
import { Columns } from "./columns";
import { RequestForm } from "./request-form";
import { StudentSearchBox } from "./student-search-box";

type Props = { desk: Desk; settings: Settings };

/**
 * Starts empty on every visit. Next.js would otherwise bring back the last
 * student, and the next request could go out under the wrong name.
 */
export function NewRequest(props: Props) {
  const { bfcacheId } = useRouter();
  const [finished, setFinished] = useState(0);
  return (
    <FindThenAsk
      key={`${bfcacheId} ${props.desk.id} ${finished}`}
      {...props}
      startFocused={finished > 0}
      onFinished={() => setFinished(finished + 1)}
    />
  );
}

function FindThenAsk({
  desk,
  settings,
  startFocused,
  onFinished,
}: Props & { startFocused: boolean; onFinished: () => void }) {
  const [student, setStudent] = useState<FoundStudent | null>(null);
  const [changing, setChanging] = useState(startFocused);
  const [hasResults, setHasResults] = useState(false);

  return (
    <>
      {student && (
        <RequestForm
          key={student.id}
          student={student}
          settings={settings}
          onChange={() => {
            setStudent(null);
            setChanging(true);
          }}
          onFinished={onFinished}
        />
      )}
      {/* Hidden, not removed: "Change" brings the same results back. */}
      <div hidden={student !== null} className="flex flex-1 flex-col">
        <Columns
          tipTitle="Check who it is"
          tips={[
            hasResults
              ? "Check the room and ID number, not only the name."
              : "Ask for their Wiscard and type the student ID.",
            "No Wiscard with them? Search by name, then check another ID.",
            "Never lend a key until you know who they are.",
          ]}
        >
          <Step number={1} title="Find the student" />
          <StudentSearchBox
            desk={desk}
            focusInput={changing && !student}
            onChoose={setStudent}
            onResults={setHasResults}
          />
          {!hasResults && (
            <div className="flex flex-col gap-3 pt-3">
              <Step number={2} title="What happened?" waiting />
              <Step number={3} title="Spare key" waiting />
              <p className="text-sm text-ink-muted">
                Choose a student to continue.
              </p>
            </div>
          )}
        </Columns>
      </div>
    </>
  );
}
