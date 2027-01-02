/** What the desk needs to know about a student's keys before doing anything. */
export type KeySituation = {
  ownKeyMissing: boolean;
  /** The one spare this student may borrow. */
  spare: { number: number; isMissing: boolean } | null;
  /** Set while the student has that spare. An empty due time means "until pickup". */
  loan: { id: string; lentAt: string; dueAt: string | null } | null;
  /** Lockout loans this semester, returned or not. */
  lockoutLoans: number;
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
/** A lockout makes no request: nothing is sent to the key shop. */
export type Issue = RequestIssue | "lockout";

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

const COUNT = ["First", "Second", "Third", "Fourth", "Fifth", "Sixth"];

/** What the next lockout loan costs. It never stops a loan. */
export function loanCostText(loansSoFar: number, settings: Settings) {
  const { freeLoans, extraLoanFee } = settings;
  const which = COUNT[loansSoFar]
    ? `${COUNT[loansSoFar]} loan`
    : `Loan ${loansSoFar + 1}`;
  return loansSoFar < freeLoans
    ? {
        title: `${which} this semester: free`,
        text: `${freeLoans} loans are free each semester, then ${extraLoanFee} each. Nothing is sent to the key shop.`,
      }
    : {
        title: `${which} this semester: ${extraLoanFee}`,
        text: `The ${freeLoans} free loans are used. You can still lend the spare. Nothing is sent to the key shop.`,
      };
}

/** The "Tell the student" card when their spare can be lent for a lockout. */
export function lockoutTips(
  returnBy: string,
  loansSoFar: number,
  { freeLoans, lateLoanFee, extraLoanFee }: Settings,
): string[] {
  return [
    `Return the spare key to this desk by ${returnBy}.`,
    `If it is late, the lock may be changed and they may be charged ${lateLoanFee}.`,
    loansSoFar < freeLoans
      ? "Next time, they can ask their House Fellow first."
      : `This loan costs ${extraLoanFee}, added to their tuition bill. Next time, ask their House Fellow first.`,
    "If their key turns out to be lost, come back and report it.",
  ];
}

/** The "Tell the student" card when they are locked out and cannot get a spare. */
export function noLoanTips(
  status: "out" | "missing" | "none",
  spareNumber: number | undefined,
  { lateLoanFee }: Settings,
): string[] {
  if (status === "out") {
    return [
      "They can only borrow their own spare key.",
      `Bring back spare #${spareNumber} to borrow it again.`,
      "If it is inside their room, ask their House Fellow to let them in.",
      `If it is missing, the lock may be changed and they may be charged ${lateLoanFee}.`,
    ];
  }
  return [
    "We have no spare key to lend them.",
    "If their own key is inside the room, ask their House Fellow to let them in.",
    ...(status === "missing"
      ? ["If their own key is lost too, tell us now. It is an emergency."]
      : []),
  ];
}

type LentInput = {
  student: string;
  spare: number;
  /** Empty when they keep it until a new key is picked up. */
  returnBy: string | null;
};

/** The confirmation after lending a spare without a new request. */
export function lentText({ student, spare, returnBy }: LentInput): SentText {
  return {
    title: "Spare key lent",
    done: [
      `Spare key #${spare} lent to ${student}`,
      "Nothing was sent to the key shop",
    ],
    next: returnBy
      ? [
          `${firstName(student)} returns it to this desk by ${returnBy}.`,
          "Check it in under Spares when it comes back.",
          "If it is late, it shows as overdue on Home.",
        ]
      : [
          `${firstName(student)} keeps it until the new key is picked up.`,
          "Check it in under Spares when it comes back.",
        ],
  };
}
