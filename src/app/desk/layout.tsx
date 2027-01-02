import type { NavItem } from "@/components/nav-link";
import { StaffLayout } from "@/components/staff-layout";

const NAV: NavItem[] = [
  { label: "Home", icon: "home", href: "/desk" },
  { label: "New", icon: "plus", href: "/desk/new" },
  { label: "Spares", icon: "key" },
  { label: "Policy", icon: "file" },
];

export default function DeskLayout({ children }: LayoutProps<"/desk">) {
  return (
    <StaffLayout initial="D" nav={NAV}>
      {children}
    </StaffLayout>
  );
}
