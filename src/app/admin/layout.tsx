import { StaffLayout } from "@/components/staff-layout";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <StaffLayout
      initial="A"
      nav={[{ label: "Home", icon: "home", href: "/admin" }]}
    >
      {children}
    </StaffLayout>
  );
}
