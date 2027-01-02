import { primaryButton } from "@/components/button-styles";
import { Notice } from "@/components/notice";
import {
  loanCostText,
  spareStatus,
  type KeySituation,
  type Settings,
} from "@/lib/key-situation";
import { Fact } from "./spare-for-request";

type Props = {
  name: string;
  situation: KeySituation;
  settings: Settings;
  returnBy: string;
  onReportLost: () => void;
};

/** Step 3 when the student is locked out: the loan, or why there is none. */
export function SpareForLockout({
  name,
  situation,
  settings,
  returnBy,
  onReportLost,
}: Props) {
  const number = situation.spare?.number;
  switch (spareStatus(situation)) {
    case "ready": {
      const cost = loanCostText(situation.lockoutLoans, settings);
      return (
        <>
          <dl className="flex flex-wrap gap-4 text-sm">
            <Fact label={`${name}’s spare key`}>Spare #{number}</Fact>
            <Fact label="Return by">
              {returnBy} ({settings.loanHours} hours)
            </Fact>
          </dl>
          <div className="rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink-soft">
            <p className="font-bold text-ink">{cost.title}</p>
            <p>{cost.text}</p>
          </div>
        </>
      );
    }
    case "out":
      return (
        <Notice kind="warning" title={`${name} already has spare #${number}`}>
          <p>Students can only borrow their own spare key, so ask where it is.</p>
        </Notice>
      );
    case "missing":
      return (
        <Notice kind="warning" title={`${name}’s spare key is missing`}>
          <p>
            There is no other spare key to borrow. If their own key is lost too,
            report a lost key.
          </p>
          <button
            type="button"
            onClick={onReportLost}
            className={`mt-2 ${primaryButton}`}
          >
            Report a lost key
          </button>
        </Notice>
      );
    case "none":
      return (
        <Notice kind="warning" title="No spare key on record for this student">
          <p>Ask their House Fellow to let them in. An admin can check the room.</p>
        </Notice>
      );
  }
}
