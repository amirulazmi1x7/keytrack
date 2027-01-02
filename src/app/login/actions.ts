"use server";

import { redirect } from "next/navigation";
import { homePathFor, type Role } from "@/lib/roles";
import { signInErrorMessage } from "@/lib/sign-in-error";
import { createClient } from "@/lib/supabase/server";

export type SignInState = { error: string; email: string };

export async function signIn(
  _previous: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const fail = (error: string) => ({ error, email });

  if (!email || !password) return fail("Enter your email and password.");

  const supabase = await createClient();
  if (!supabase) return fail(signInErrorMessage(undefined));

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) return fail(signInErrorMessage(error.code));

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle<{ role: Role }>();
  if (!profile) {
    await supabase.auth.signOut({ scope: "local" });
    return fail(
      profileError
        ? signInErrorMessage(undefined)
        : "This login isn't set up in KeyTrack yet. Ask an admin for access.",
    );
  }

  redirect(homePathFor(profile.role));
}

export async function signOut() {
  const supabase = await createClient();
  // "local" signs out this browser only, not the person's other devices.
  await supabase?.auth.signOut({ scope: "local" });
  redirect("/login");
}
