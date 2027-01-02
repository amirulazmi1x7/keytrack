import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseSettings } from "@/lib/supabase/settings";

/**
 * Runs before every signed-in page. It renews the login when it is about to
 * expire and turns away visitors. Each page still checks the person and their
 * role itself (requireRole in src/lib/auth.ts).
 */
export async function proxy(request: NextRequest) {
  const toLogin = () => NextResponse.redirect(new URL("/login", request.url));

  const settings = getSupabaseSettings();
  if (!settings) return toLogin();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(settings.url, settings.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [name, value] of Object.entries(headers)) {
          response.headers.set(name, value);
        }
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  return data ? response : toLogin();
}

export const config = {
  matcher: [
    "/student/:path*",
    "/desk/:path*",
    "/key-shop/:path*",
    "/admin/:path*",
  ],
};
