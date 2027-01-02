import { StaffLayout } from "@/components/staff-layout";

export default function KeyShopLayout({ children }: LayoutProps<"/key-shop">) {
  return (
    <StaffLayout
      initial="K"
      nav={[{ label: "Home", icon: "home", href: "/key-shop" }]}
    >
      {children}
    </StaffLayout>
  );
}
