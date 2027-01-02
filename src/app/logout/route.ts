import { createClient } from "@/lib/supabase/server";

/**
 * Logs out, then loads the login page from scratch. A normal Next.js link or
 * action keeps the last page hidden in the tab, which is not safe on a shared
 * desk computer.
 */
export async function POST() {
  const supabase = await createClient();
  // "local" signs out this browser only, not the person's other devices.
  await supabase?.auth.signOut({ scope: "local" });
  return new Response(null, { status: 303, headers: { Location: "/login" } });
}
