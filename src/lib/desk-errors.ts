/**
 * Wording for the errors the database can return, by the short name it puts in
 * "hint". From the Figma frame "FD-08 Desk error messages".
 */
const DESK_ERRORS = {
  not_allowed: {
    title: "You cannot do this",
    text: "Your account does not cover this hall. Ask your supervisor.",
  },
  student_not_found: {
    title: "Student not found",
    text: "They may live in a hall that another desk serves.",
  },
  request_already_open: {
    title: "This room already has an open request",
    text: "Someone sent it before you. Open it before sending anything new.",
  },
  no_open_request: {
    title: "The room’s request is closed",
    text: "Send a new lost key request instead.",
  },
  already_reported: {
    title: "This key is already reported lost",
    text: "It is on the room’s open request. You do not need to add it again.",
  },
  no_key: {
    title: "No key on record for this student",
    text: "Ask an admin to check the keys for this room.",
  },
  loan_not_found: {
    title: "Spare key loan not found",
    text: "It may belong to another desk.",
  },
  already_returned: {
    title: "This spare is already checked in",
    text: "Someone else checked it in. The form is up to date now.",
  },
  already_missing: {
    title: "This spare is already marked missing",
    text: "Someone else marked it. The form is up to date now.",
  },
  not_missing: {
    title: "This spare is not marked missing",
    text: "Someone else changed it. The form is up to date now.",
  },
  return_instead: {
    title: "Check the spare in instead",
    text: "A lock change was requested for this spare, so this cannot be undone here.",
  },
  too_late_to_undo: {
    title: "It is too late to undo this",
    text: "A check in can be undone for 15 minutes.",
  },
  not_returned: {
    title: "This spare is already out again",
    text: "Someone else undid the check in. The form is up to date now.",
  },
  request_changed: {
    title: "This check in cannot be undone",
    text: "It changed a lock change request. Call the key shop if this was a mistake.",
  },
  no_spare: {
    title: "No spare key on record for this student",
    text: "Ask their House Fellow to let them in. An admin can check the room.",
  },
  spare_missing: {
    title: "This student’s spare key is missing",
    text: "A roommate’s spare cannot be lent. Ask their House Fellow to let them in.",
  },
  spare_already_out: {
    title: "This spare key is already out",
    text: "Check it in first, or mark it missing.",
  },
};

export type DeskError = keyof typeof DESK_ERRORS;
export type ErrorText = { title: string; text: string };

export const NOT_SENT: ErrorText = {
  title: "The request was not sent",
  text: "Your answers are still here. Check your connection and try again.",
};

export const NOT_LENT: ErrorText = {
  title: "The loan was not saved",
  text: "Check your connection and try again before you hand over the key.",
};

export const NOT_SAVED: ErrorText = {
  title: "This was not saved",
  text: "Check your connection and try again.",
};

export function isDeskError(hint: string | undefined): hint is DeskError {
  return hint !== undefined && Object.hasOwn(DESK_ERRORS, hint);
}

export function errorText(error: DeskError): ErrorText {
  return DESK_ERRORS[error];
}
