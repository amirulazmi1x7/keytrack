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
