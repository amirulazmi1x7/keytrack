import { FrostedCard } from "@/components/frosted-card";
import { TipCard } from "@/components/tip-card";

type Props = { tipTitle: string; tips: string[]; children: React.ReactNode };

/** The form on the left and the yellow card on the right. */
export function Columns({ tipTitle, tips, children }: Props) {
  return (
    <div className="flex flex-1 flex-col gap-4 lg:flex-row">
      <FrostedCard className="flex min-w-0 flex-1 flex-col gap-3.5 py-5">
        {children}
      </FrostedCard>
      <div className="lg:w-82.5">
        <TipCard title={tipTitle} tips={tips} />
      </div>
    </div>
  );
}
