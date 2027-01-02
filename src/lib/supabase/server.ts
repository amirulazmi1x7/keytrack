import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseSettings } from "./settings";

/** A database connection acting as the signed-in person, or null with no database. */
export async function createClient() {
  const settings = getSupabaseSettings();
  if (!settings) return null;

  const cookieStore = await cookies();
  return createServerClient(settings.url, settings.key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Pages can't set cookies, only actions can. src/proxy.ts renews the
          // login before a page runs, so there is nothing to save here.
        }
      },
    },
  });
}
