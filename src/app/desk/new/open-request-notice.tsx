import { secondaryButton } from "@/components/button-styles";
import { Notice } from "@/components/notice";
import {
  requestLine,
  sinceText,
  type OpenRequest,
  type RequestIssue,
} from "@/lib/key-situation";

/** Shown before "What happened?", so the same key is not reported twice. */
export function OpenRequestNotice({
  name,
  requests,
  onSomethingElse,
}: {
  name: string;
  requests: OpenRequest[];
  onSomethingElse: () => void;
}) {
  return (
    <Notice kind="warning" title={`${name} already has an open request`}>
      {requests.map((request) => (
        <p key={request.code}>{requestLine(request)}</p>
      ))}
      <p>No need to send it again.</p>
      <button
        type="button"
        onClick={onSomethingElse}
        className={`mt-2 ${secondaryButton}`}
      >
        Something else happened
      </button>
    </Notice>
  );
}

/** A roommate already reported a lost key, so the lock is being changed anyway. */
export function RoomRequestNotice({
  name,
  room,
  request,
}: {
  name: string;
  room: string;
  request: OpenRequest;
}) {
  const kind =
    request.issue === "lost" ? "lost key request" : "lock change request";
  return (
    <Notice kind="warning" title={`${room} already has an open ${kind}`}>
      <p>
        #{request.code}
        {!request.isOwn && ` · Reported by ${request.reportedBy}`} ·{" "}
        {sinceText(request)}. Add {name}’s lost key to it instead of sending a
        new one.
        {!request.isOwn && ` Do not tell ${name} who reported it.`}
      </p>
    </Notice>
  );
}

export function AlreadyReported({ issue }: { issue: RequestIssue }) {
  return (
    <Notice kind="warning" title={`This key is already reported ${issue}`}>
      <p>
        {issue === "lost"
          ? "It is on the room’s open request. You do not need to add it again."
          : "The key shop was already asked to pick it up."}
      </p>
    </Notice>
  );
}
