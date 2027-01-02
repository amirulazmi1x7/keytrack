import { FrostedCard } from "./frosted-card";

type Props = {
  value: number;
  label: string;
  /** A short red tag beside the number, such as "1 overdue". */
  warning?: string;
};

export function StatCard({ value, label, warning }: Props) {
  return (
    <FrostedCard className="py-3.5">
      <p className="flex items-center gap-2 text-[1.75rem] leading-tight font-bold">
        {value}
        {warning && (
          <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">
            {warning}
          </span>
        )}
      </p>
      <p className="text-sm font-medium text-ink-soft">{label}</p>
    </FrostedCard>
  );
}
