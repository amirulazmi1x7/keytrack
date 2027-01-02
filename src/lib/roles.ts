export type Role = "student" | "desk" | "key_shop" | "admin";

const HOME_PATHS: Record<Role, string> = {
  student: "/student",
  desk: "/desk",
  key_shop: "/key-shop",
  admin: "/admin",
};

/** The page each role lands on after signing in. */
export function homePathFor(role: Role): string {
  return HOME_PATHS[role];
}
