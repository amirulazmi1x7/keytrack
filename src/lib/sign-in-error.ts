/** Turns a Supabase sign-in error code into words for the login page. */
export function signInErrorMessage(code: string | undefined): string {
  switch (code) {
    case "invalid_credentials":
      // Never say which one is wrong: that would reveal who has a login.
      return "That email and password don't match. Check them and try again.";
    case "over_request_rate_limit":
      return "Too many tries. Wait a few minutes, then try again.";
    default:
      return "We couldn't sign you in right now. Try again in a moment.";
  }
}
