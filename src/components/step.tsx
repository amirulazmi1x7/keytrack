type Props = {
  number: number;
  title: string;
  /** Greyed out until the steps before it are done. */
  waiting?: boolean;
};

/** A numbered heading in a form that is filled in step by step. */
export function Step({ number, title, waiting = false }: Props) {
  return (
    <h2
      className={`flex items-center gap-2.5 text-[0.9375rem] font-bold ${
        waiting ? "text-ink-muted" : ""
      }`}
    >
      <span
        className={`flex size-5.5 shrink-0 items-center justify-center rounded-full text-xs ${
          waiting ? "bg-line text-ink-soft" : "bg-brand text-white"
        }`}
      >
        {number}
      </span>
      {title}
    </h2>
  );
}
