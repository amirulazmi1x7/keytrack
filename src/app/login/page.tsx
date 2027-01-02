import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { homePathFor } from "@/lib/roles";
import { getSupabaseSettings } from "@/lib/supabase/settings";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in | KeyTrack" };

// Layout from the "Home Screen" frame in the Student App. It asks for an email,
// not a NetID, and has no UW logo: a public demo must not look like UW's login.
export default function LoginPage() {
  const hasDatabase = getSupabaseSettings() !== null;

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-100 rounded-2xl border border-line bg-white/70 shadow-lg backdrop-blur-xl">
        <div className="border-b border-line px-9 py-8 text-center">
          <h1 className="text-4xl font-bold text-brand">KeyTrack</h1>
          <p className="mt-2 text-sm text-ink-soft">
            Track a dorm key replacement from report to pickup.
          </p>
        </div>
        <div className="px-9 py-7">
          {hasDatabase ? (
            <>
              <LoginForm />
              <p className="mt-5 text-center text-sm text-ink-soft">
                Use your KeyTrack login, not your NetID.
              </p>
            </>
          ) : (
            <p className="text-center text-ink-soft">
              Logging in isn&apos;t available on this site yet.
            </p>
          )}
        </div>
      </div>
      {hasDatabase && (
        <Suspense>
          <SkipIfSignedIn />
        </Suspense>
      )}
    </main>
  );
}

async function SkipIfSignedIn() {
  const user = await getCurrentUser();
  if (user) redirect(homePathFor(user.role));
  return null;
}
