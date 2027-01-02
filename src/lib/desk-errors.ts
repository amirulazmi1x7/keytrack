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

export function isDeskError(hint: string | undefined): hint is DeskError {
  return hint !== undefined && Object.hasOwn(DESK_ERRORS, hint);
}

export function errorText(error: DeskError): ErrorText {
  return DESK_ERRORS[error];
}
