type Props = {
  on: boolean;
  /** The student's first name when both of their keys are missing. */
  suggestedFor: string | null;
  onChange: (on: boolean) => void;
};

export function EmergencySwitch({ on, suggestedFor, onChange }: Props) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm outline-brand has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-disabled:cursor-not-allowed ${
        on
          ? "border-brand bg-brand-soft ring-1 ring-brand"
          : "border-line-strong bg-white/50"
      }`}
    >
      <span className="flex-1">
        <span className="block font-semibold">
          Emergency
          {suggestedFor &&
            ` (suggested: both of ${suggestedFor}’s keys are missing)`}
        </span>
        <span className="block text-ink-soft">
          Use when the student’s own key and the spare key are both missing.
          Moves this request to the top of the key shop’s queue.
        </span>
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={on}
        onChange={(event) => onChange(event.target.checked)}
        className="relative h-5 w-9 shrink-0 cursor-[inherit] appearance-none rounded-full bg-line-strong outline-none transition-colors before:absolute before:top-0.5 before:left-0.5 before:size-4 before:rounded-full before:bg-white before:transition-transform checked:bg-brand checked:before:translate-x-4 motion-reduce:transition-none motion-reduce:before:transition-none"
      />
    </label>
  );
}
