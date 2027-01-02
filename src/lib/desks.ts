export type Desk = { id: string; name: string; halls: string[] };

/** The desk a worker is at now: their last pick if they still cover it, or their first. */
export function pickCurrentDesk(
  desks: Desk[],
  currentDeskId: string | null,
): Desk | null {
  return desks.find((desk) => desk.id === currentDeskId) ?? desks[0] ?? null;
}

const list = new Intl.ListFormat("en-US", { type: "conjunction" });

/** For example "Serves Barnard and Chadbourne". */
export function servesText(desk: Desk): string {
  return desk.halls.length
    ? `Serves ${list.format(desk.halls)}`
    : "Serves no halls yet";
}
