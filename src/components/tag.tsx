const colors = {
  gray: "bg-line/60 text-ink-soft",
  yellow: "bg-warn-soft text-warn-ink",
  green: "bg-good-soft text-good-ink",
  red: "bg-brand-soft text-brand",
  solid: "bg-brand text-white",
};

type Props = { color: keyof typeof colors; children: React.ReactNode };

/** A small rounded label, such as "Scheduled" or "Overdue". */
export function Tag({ color, children }: Props) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${colors[color]}`}
    >
      {children}
    </span>
  );
}
