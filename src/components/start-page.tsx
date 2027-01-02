import { Suspense } from "react";
import { signOut } from "@/app/login/actions";
import { requireRole } from "@/lib/auth";
import type { Role } from "@/lib/roles";

type Props = { role: Role; title: string; comingNext: string };

/** Simple first page for a role, until its real home screen is built. */
export function StartPage(props: Props) {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6">
      <Suspense fallback={<p className="text-ink-muted">Loading…</p>}>
        <SignedInContent {...props} />
      </Suspense>
    </main>
  );
}

async function SignedInContent({ role, title, comingNext }: Props) {
  const user = await requireRole(role);

  return (
    <div className="rounded-2xl border border-line bg-white p-8">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-3 text-ink-soft">Signed in as {user.name}.</p>
      <p className="mt-1 text-ink-soft">{comingNext}</p>
      <form action={signOut} className="mt-6">
        <button
          type="submit"
          className="h-11 rounded-lg border border-ink-muted bg-white px-4 font-semibold hover:bg-page focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Log out
        </button>
      </form>
    </div>
  );
}
