"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = {
  label: string;
  icon: "home" | "plus" | "key" | "file";
  /** Leave out until the page is built: the item then shows dimmed. */
  href?: string;
};

const itemClass =
  "flex h-16 w-14 flex-col items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold text-white";

export function NavLink({ label, icon, href }: NavItem) {
  const isCurrent = usePathname() === href;
  const content = (
    <>
      <Image src={`/icons/${icon}.svg`} alt="" width={20} height={20} />
      {label}
    </>
  );

  if (!href) {
    return (
      <span
        aria-disabled="true"
        title={`${label} is not built yet`}
        className={`${itemClass} cursor-not-allowed border-transparent opacity-55`}
      >
        {content}
      </span>
    );
  }
  // On its own page a link loads it from scratch, so "New" gives an empty form.
  const Anchor = isCurrent ? "a" : Link;
  return (
    <Anchor
      href={href}
      aria-current={isCurrent ? "page" : undefined}
      className={`${itemClass} focus-visible:outline-2 focus-visible:outline-white ${
        isCurrent
          ? "border-white/20 bg-white/10"
          : "border-transparent hover:bg-white/10"
      }`}
    >
      {content}
    </Anchor>
  );
}
