import Image from "next/image";
import { useEffect, useRef } from "react";
import { roomText, type FoundStudent } from "@/lib/student-search";

type Props = {
  student: FoundStudent;
  onChange: () => void;
  /** True while a request for this student is being sent. */
  disabled: boolean;
};

export function ChosenStudent({ student, onChange, disabled }: Props) {
  // The button that was pressed is gone now, so move keyboard users here.
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => card.current?.focus(), []);

  return (
    <div
      ref={card}
      tabIndex={-1}
      role="group"
      aria-label="Chosen student"
      className="flex flex-wrap items-center gap-3 rounded-[10px] border border-good-line bg-white/60 px-3.5 py-3 outline-none"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-page">
        <Image src="/icons/user.svg" alt="" width={20} height={20} />
      </span>
      <div className="min-w-0 flex-1 basis-52">
        <p className="text-[0.9375rem] font-bold">{student.name}</p>
        <p className="text-sm text-ink-soft">
          {roomText(student, { withHall: true })}
        </p>
      </div>
      <p className="text-sm font-medium text-warn-ink">Check their ID</p>
      <button
        type="button"
        onClick={onChange}
        disabled={disabled}
        className="-my-2 rounded-lg px-2 py-2.5 text-sm font-semibold text-brand hover:underline disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-brand"
      >
        Change
      </button>
    </div>
  );
}
