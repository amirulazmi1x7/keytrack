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
