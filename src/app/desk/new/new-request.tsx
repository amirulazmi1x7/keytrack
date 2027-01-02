"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FrostedCard } from "@/components/frosted-card";
import { Step } from "@/components/step";
import { TipCard } from "@/components/tip-card";
import type { Desk } from "@/lib/desks";
import type { FoundStudent } from "@/lib/student-search";
import { ChosenStudent } from "./chosen-student";
import { StudentSearchBox } from "./student-search-box";

/**
 * Starts empty on every visit. Next.js would otherwise bring back the last
 * student, and the next request could go out under the wrong name.
 */
export function NewRequest({ desk }: { desk: Desk }) {
  const { bfcacheId } = useRouter();
  return <Form key={`${bfcacheId} ${desk.id}`} desk={desk} />;
}

function Form({ desk }: { desk: Desk }) {
  const [student, setStudent] = useState<FoundStudent | null>(null);
  const [changing, setChanging] = useState(false);
  const [hasResults, setHasResults] = useState(false);

  return (
    <div className="flex flex-1 flex-col gap-4 lg:flex-row">
      <FrostedCard className="flex min-w-0 flex-1 flex-col gap-3.5 py-5">
        <Step number={1} title="Find the student" />
        {student && (
          <ChosenStudent
            student={student}
            onChange={() => {
              setStudent(null);
              setChanging(true);
            }}
          />
        )}
        {/* Hidden, not removed: "Change" brings the same results back. */}
        <div hidden={student !== null}>
          <StudentSearchBox
            desk={desk}
            focusInput={changing && !student}
            onChoose={setStudent}
            onResults={setHasResults}
          />
        </div>
        {(student || !hasResults) && (
          <div className="flex flex-col gap-3 pt-3">
            <Step number={2} title="What happened?" waiting />
            <Step number={3} title="Spare key" waiting />
            <p className="text-sm text-ink-muted">
              {student
                ? "These steps are not built yet."
                : "Choose a student to continue."}
            </p>
          </div>
        )}
      </FrostedCard>
      <div className="lg:w-82.5">
        <TipCard
          title="Check who it is"
          tips={[
            hasResults || student
              ? "Check the room and ID number, not only the name."
              : "Ask for their Wiscard and type the student ID.",
            "No Wiscard with them? Search by name, then check another ID.",
            "Never lend a key until you know who they are.",
          ]}
        />
      </div>
    </div>
  );
}
