"use server";

import { refresh } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Saves the desk a worker is at now. The database refuses desks they don't cover. */
export async function switchDesk(deskId: string): Promise<{ ok: boolean }> {
  await requireRole("desk");
  const supabase = await createClient();
  if (!supabase) return { ok: false };

  const { error } = await supabase.rpc("set_current_desk", { desk_id: deskId });
  if (error) return { ok: false };

  refresh();
  return { ok: true };
}
