import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getWorkerDesks } from "@/lib/desk-data";
import { pickCurrentDesk } from "@/lib/desks";
import { getSettings } from "@/lib/key-data";
import { NewRequest } from "./new-request";

export const metadata: Metadata = { title: "New key request | KeyTrack" };

export default function NewRequestPage() {
  return (
    <>
      <header>
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-1.5 text-sm font-medium">
            <li>
              <Link
                href="/desk"
                className="text-ink-muted hover:underline focus-visible:outline-2 focus-visible:outline-brand"
              >
                Home
              </Link>
            </li>
            <li aria-hidden="true">
              <Image
                src="/icons/chevron-right.svg"
                alt=""
                width={12}
                height={12}
              />
            </li>
            <li aria-current="page">New key request</li>
          </ol>
        </nav>
        <h1 className="mt-3 text-[2rem] leading-tight font-bold">
          New key request
        </h1>
      </header>
      <Suspense fallback={<p className="text-ink-soft">Loading…</p>}>
        <NewRequestForDesk />
      </Suspense>
    </>
  );
}

async function NewRequestForDesk() {
  const user = await requireRole("desk");
  const [{ desks, currentDeskId }, settings] = await Promise.all([
    getWorkerDesks(user.id),
    getSettings(),
  ]);
  const desk = pickCurrentDesk(desks, currentDeskId);
  if (!desk) {
    return (
      <p className="text-ink-soft">
        You are not assigned to a desk yet. Ask an admin to add you.
      </p>
    );
  }
  return <NewRequest desk={desk} settings={settings} />;
}
