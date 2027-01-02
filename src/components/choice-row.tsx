type Props<Value extends string> = {
  name: string;
  /** The id of the text that asks the question. */
  labelledBy: string;
  options: { value: Value; label: string; disabled?: boolean }[];
  value: Value | null;
  onChange: (value: Value) => void;
  /** The id of an error message, when nothing was chosen. */
  errorId?: string;
};

/** Radio buttons drawn as a row of large buttons. Arrow keys move between them. */
export function ChoiceRow<Value extends string>({
  name,
  labelledBy,
  options,
  value,
  onChange,
  errorId,
}: Props<Value>) {
  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      aria-describedby={errorId}
      className="flex flex-col gap-2 sm:flex-row"
    >
      {options.map((option) => (
        <label
          key={option.value}
          className={`relative flex min-h-10 flex-1 cursor-pointer items-center justify-center rounded-lg border bg-white px-3 py-2 text-center text-sm font-medium text-ink-soft outline-brand hover:bg-page has-checked:border-brand has-checked:bg-brand-soft has-checked:font-semibold has-checked:text-brand has-checked:ring-1 has-checked:ring-brand has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-disabled:cursor-not-allowed has-disabled:opacity-60 ${
            errorId ? "border-brand" : "border-line-strong"
          }`}
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            disabled={option.disabled}
            onChange={() => onChange(option.value)}
            className="absolute inset-0 cursor-[inherit] appearance-none outline-none"
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}
