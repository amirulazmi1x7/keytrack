/** What the desk needs to know about a student's keys before doing anything. */
export type KeySituation = {
  ownKeyMissing: boolean;
  /** The one spare this student may borrow. */
  spare: { number: number; isMissing: boolean } | null;
  /** Set while the student has that spare. An empty due time means "until pickup". */
  loan: { id: string; lentAt: string; dueAt: string | null } | null;
};

/** Rules and amounts Housing may still change. They live in the database. */
export type Settings = {
  loanHours: number;
  freeLoans: number;
  lostKeyFee: string;
  lateLoanFee: string;
  extraLoanFee: string;
};

export type RequestIssue = "lost" | "broken";

export const NOTE_LENGTH = 500;

export const BROKEN_REASONS = {
  bent: "Key is bent",
  key_not_working: "Key does not work",
  fob_not_working: "Fob does not work",
} as const;
export type BrokenReason = keyof typeof BROKEN_REASONS;

export type SpareStatus = "ready" | "out" | "missing" | "none";

export function spareStatus({ spare, loan }: KeySituation): SpareStatus {
  if (!spare) return "none";
  // A borrowed spare that is lost keeps its loan open, so check this first.
  if (spare.isMissing) return "missing";
  return loan ? "out" : "ready";
}

export const firstName = (name: string) => name.split(" ")[0];

type TipsInput = {
  settings: Settings;
  emergency: boolean;
  /** The student has their spare, or is about to get it. */
  hasSpare: boolean;
};

/** The "Tell the student" card. */
export function tipsFor(
  issue: RequestIssue,
  { settings, emergency, hasSpare }: TipsInput,
): string[] {
  const noSpare = "We have no spare key to lend them.";
  if (issue === "broken") {
    return [
      "The key shop will pick up the broken key and repair it.",
      ...(hasSpare ? ["They can use the spare key until then."] : []),
      "They can follow each step in KeyTrack.",
      ...(hasSpare
        ? ["Return the spare key when they pick up the repaired one."]
        : []),
    ];
  }
  return [
    ...(emergency
      ? ["Their request goes to the top of the key shop’s queue."]
      : []),
    ...(emergency && !hasSpare ? [noSpare] : []),
    "The lock will be changed. All old keys and spares for the room stop working then.",
    "Everyone in the room gets a new key, from this desk.",
    ...(emergency
      ? []
      : ["It usually takes 3 to 7 days, longer during breaks."]),
    "They can follow every step in KeyTrack.",
    `Replacement fee: ${settings.lostKeyFee}, added to their tuition bill.`,
    ...(hasSpare
      ? ["Return the spare key when they pick up the new one."]
      : []),
    "If they find the old key, tell the desk right away.",
  ];
}

export type SentText = { title: string; done: string[]; next: string[] };

type SentInput = {
  issue: RequestIssue;
  emergency: boolean;
  student: string;
  /** For example "Ogg 305". */
  room: string;
  /** The spare the student now has, if any. */
  spare: number | null;
  /** False when they already had it before this request. */
  lentNow: boolean;
};

/** What the confirmation says was done, and what the desk does next. */
export function sentText(input: SentInput): SentText {
  const { issue, emergency, student, room, spare, lentNow } = input;
  const name = firstName(student);
  const spareLine = !spare
    ? []
    : lentNow
      ? [`Spare key #${spare} lent to ${student}`]
      : [`${name} keeps spare key #${spare} until the new key is picked up`];

  if (issue === "broken") {
    return {
      title: "Pickup requested",
      done: [...spareLine, "The key shop was asked to pick up the broken key"],
      next: [
        "Keep the broken key at the desk until the key shop collects it.",
        "You can see each step on Home.",
        spare
          ? `When the repaired key comes back, hand it out and collect spare key #${spare}.`
          : "When the repaired key comes back, hand it out.",
      ],
    };
  }

  const newKeys = `New keys come to this desk, one for each person in ${room}.`;
  const collect = spare
    ? `Hand them out. Collect the old keys and spare #${spare}.`
    : "Hand them out. Collect the old keys.";
  const afterHours =
    "If the key shop is closed, follow the after-hours steps in the key policy.";
  if (emergency) {
    return {
      title: "Sent as an emergency",
      done: [...spareLine, "The request is at the top of the key shop’s queue"],
      next: spare
        ? [afterHours, newKeys, collect]
        : [
            `${name} has no key to the room. Stay in touch until the lock is changed.`,
            afterHours,
            newKeys,
          ],
    };
  }
  return {
    title: "Sent to the key shop",
    done: [...spareLine, "The request is in the key shop’s queue"],
    next: [
      `The key shop changes the lock, usually within 3 to 7 days. Old keys${spare ? ` and spare #${spare}` : ""} stop working then.`,
      newKeys,
      collect,
    ],
  };
}
