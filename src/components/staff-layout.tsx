import { NavLink, type NavItem } from "./nav-link";

type Props = {
  /** The role's first letter, shown in the circle. */
  initial: string;
  nav: NavItem[];
  children: React.ReactNode;
};

/**
 * The red sidebar and page area shared by every staff screen. It does not check
 * who is signed in: each page must still call requireRole.
 */
export function StaffLayout({ initial, nav, children }: Props) {
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 flex h-screen w-18 shrink-0 flex-col items-center gap-5 overflow-y-auto bg-brand py-8">
        <div
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-xl font-bold text-brand"
        >
          {initial}
        </div>
        <nav aria-label="Main" className="my-auto">
          <ul className="flex flex-col gap-5">
            {nav.map((item) => (
              <li key={item.label}>
                <NavLink {...item} />
              </li>
            ))}
          </ul>
        </nav>
        <form action="/logout" method="post">
          <button
            type="submit"
            className="h-11 w-16 rounded-xl text-xs font-semibold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
          >
            Log out
          </button>
        </form>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col gap-5 px-5 pt-10 pb-6 md:px-10">
        {children}
      </main>
    </div>
  );
}
