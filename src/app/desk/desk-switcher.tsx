"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useTransition } from "react";
import { servesText, type Desk } from "@/lib/desks";
import { switchDesk } from "./actions";

type Props = { desks: Desk[]; current: Desk };

export function DeskSwitcher({ desks, current }: Props) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const container = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  // Close on Escape or a click anywhere else.
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    }
    function onPointerDown(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  function choose(desk: Desk) {
    startTransition(async () => {
      const { ok } = desk.id === current.id ? { ok: true } : await switchDesk(desk.id);
      startTransition(() => {
        setFailed(!ok);
        if (ok) {
          setOpen(false);
          toggle.current?.focus();
        }
      });
    });
  }

  return (
    <div ref={container} className="relative">
      <button
        ref={toggle}
        type="button"
        aria-expanded={open}
        aria-controls="desk-menu"
        onClick={() => {
          setFailed(false);
          setOpen(!open);
        }}
        className="flex h-11 items-center gap-1.5 rounded-lg border border-line-strong bg-white px-3.5 text-sm font-semibold text-ink-soft hover:bg-page focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        Desk: {current.name}
        <Image src="/icons/chevron-down.svg" alt="" width={16} height={16} />
      </button>
      <div
        id="desk-menu"
        hidden={!open}
        className="absolute top-full left-0 mt-1.5 w-75 max-w-[calc(100vw-7rem)] rounded-xl border border-line-strong bg-white px-2 pt-3 pb-2 shadow-xl md:right-0 md:left-auto"
      >
        <p className="px-3 pb-2 text-sm font-medium text-ink-soft">
          Desks you cover
        </p>
        <ul className="space-y-1">
          {desks.map((desk) => {
            const isCurrent = desk.id === current.id;
            return (
              <li key={desk.id}>
                <button
                  type="button"
                  disabled={pending}
                  aria-current={isCurrent ? "true" : undefined}
                  onClick={() => choose(desk)}
                  className={`w-full rounded-lg px-3 py-2.5 text-left hover:bg-page focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-60 ${
                    isCurrent ? "bg-page" : ""
                  }`}
                >
                  <span className="block text-sm font-semibold">
                    {desk.name}
                    {isCurrent && " (current desk)"}
                  </span>
                  <span className="block text-sm text-ink-soft">
                    {servesText(desk)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <p
          role="alert"
          className="px-3 pt-2 text-sm font-medium text-brand empty:hidden"
        >
          {failed ? "We couldn't switch desks. Try again." : ""}
        </p>
      </div>
    </div>
  );
}
