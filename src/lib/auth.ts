import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { homePathFor, type Role } from "./roles";
import { createClient } from "./supabase/server";

export type CurrentUser = { id: string; name: string; role: Role };

/**
 * The signed-in person, or null. Asks Supabase instead of trusting the cookie.
 * `cache` means one check per page load, however many components ask.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  // Wait for a real visit: a login must never be checked ahead of time.
  await connection();

  const supabase = await createClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, name, role")
    .eq("id", user.id)
    .maybeSingle<CurrentUser>();
  if (error) throw new Error("Could not load the profile", { cause: error });
  return profile;
});

/** Call this in every signed-in page. Sends everyone else where they belong. */
export async function requireRole(role: Role): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== role) redirect(homePathFor(user.role));
  return user;
}
