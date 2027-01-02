// Housing runs on Madison time, whatever the computer is set to.
const timeZone = "America/Chicago";

const time = new Intl.DateTimeFormat("en-US", {
  timeZone,
  hour: "numeric",
  minute: "2-digit",
});

/** For example "2:14 PM". */
export function timeText(when: string): string {
  return time.format(new Date(when));
}

const dayTime = new Intl.DateTimeFormat("en-US", {
  timeZone,
  weekday: "short",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/** For example "Thu, Dec 17, 2:14 PM". */
export function dayTimeText(when: string): string {
  return dayTime.format(new Date(when));
}

export function hoursFrom(when: string, hours: number): string {
  return new Date(Date.parse(when) + hours * 60 * 60 * 1000).toISOString();
}

const date = new Intl.DateTimeFormat("en-US", {
  timeZone,
  month: "short",
  day: "numeric",
});

/** For example "Dec 12". */
export function dateText(when: string): string {
  return date.format(new Date(when));
}

/** The time if it was today, otherwise the date. */
export function updatedText(when: string, now: string): string {
  return dateText(when) === dateText(now) ? timeText(when) : dateText(when);
}

const isoDay = new Intl.DateTimeFormat("en-CA", {
  timeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Counts days on the Madison calendar, so clock changes do not matter. */
function dayNumber(when: string): number {
  return Date.parse(`${isoDay.format(new Date(when))}T00:00:00Z`) / 86_400_000;
}

export function daysBetween(from: string, to: string): number {
  return dayNumber(to) - dayNumber(from);
}

/** Weeks run from Monday to Sunday. */
export function isThisWeek(when: string, now: string): boolean {
  // Day 0 was a Thursday, so adding 3 puts Mondays at the start of each 7.
  const week = (day: number) => Math.floor((day + 3) / 7);
  return week(dayNumber(when)) === week(dayNumber(now));
}
