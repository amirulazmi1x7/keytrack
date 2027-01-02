"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { primaryButton, secondaryButton } from "./button-styles";

type Props = {
  title: string;
  subtitle: string;
  done: string[];
  next: string[];
  /**
   * Clears the form. Runs for every way out of here, Escape and the browser's
   * Back button included, so a finished form can never be sent again.
   */
  onAnother: () => void;
};

/** The pop-up after something was saved: what was done and what comes next. */
export function Confirmation({
  title,
  subtitle,
  done,
  next,
  onAnother,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    // Not a button: pressing Enter twice on the form must not close this unread.
    heading.current?.focus();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="confirmation-title"
      onCancel={(event) => {
        event.preventDefault();
        onAnother();
      }}
      className="m-auto w-120 max-w-[calc(100vw-2rem)] rounded-3xl bg-white p-6 text-ink shadow-2xl backdrop:bg-[#121217]/45"
    >
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-good-soft">
          <Image
            src="/icons/check-green.svg"
            alt=""
            width={20}
            height={20}
            loading="eager"
          />
        </span>
        <div>
          <h2
            ref={heading}
            id="confirmation-title"
            tabIndex={-1}
            className="text-lg leading-tight font-bold outline-none"
          >
            {title}
          </h2>
          <p className="text-sm text-ink-soft">{subtitle}</p>
        </div>
      </div>
      <ul className="mt-4 space-y-2 text-sm text-ink-soft">
        {done.map((line) => (
          <li key={line} className="flex gap-2.5">
            <Image
              src="/icons/done.svg"
              alt=""
              width={16}
              height={16}
              loading="eager"
              className="mt-0.5 size-4"
            />
            {line}
          </li>
        ))}
      </ul>
      <div className="mt-4 rounded-lg bg-page px-3.5 py-3 text-sm">
        <h3 className="font-bold">What happens next</h3>
        <ol className="mt-2 list-decimal space-y-2 pl-5 text-ink-soft">
          {next.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ol>
      </div>
      <div className="mt-4 flex flex-wrap justify-end gap-2.5">
        <button type="button" onClick={onAnother} className={secondaryButton}>
          Start another
        </button>
        <Link href="/desk" onClick={onAnother} className={primaryButton}>
          Back to Home
        </Link>
      </div>
    </dialog>
  );
}
