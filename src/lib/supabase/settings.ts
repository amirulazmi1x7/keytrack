/**
 * Where the database is, or null when this site has none yet (the live demo).
 * Both values are safe to show in a browser: the access rules decide what
 * each person can see.
 */
export function getSupabaseSettings(): { url: string; key: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}
