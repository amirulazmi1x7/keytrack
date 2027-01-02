"use client";

import { useActionState } from "react";
import { signIn } from "./actions";

const fieldClass =
  "mt-1.5 block h-11 w-full rounded-lg border border-ink-muted bg-white px-3.5 text-ink focus:outline-2 focus:outline-offset-2 focus:outline-brand";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(signIn, {
    error: "",
    email: "",
  });

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <label htmlFor="email" className="font-semibold">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          defaultValue={state.email}
          className={fieldClass}
        />
      </div>
      <div>
        <label htmlFor="password" className="font-semibold">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={fieldClass}
        />
      </div>
      {/* Always on the page, so screen readers announce a new message. */}
      <p role="alert" className="text-sm font-medium text-brand empty:hidden">
        {state.error}
      </p>
      <button
        type="submit"
        disabled={pending}
        className="h-11 w-full rounded-lg bg-brand font-semibold text-white hover:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Log in"}
      </button>
    </form>
  );
}
