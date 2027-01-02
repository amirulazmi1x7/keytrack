import Image from "next/image";

/** The yellow card beside a form: what to check, or what to tell the student. */
export function TipCard({ title, tips }: { title: string; tips: string[] }) {
  return (
    <aside className="rounded-xl border border-warn-line bg-warn-soft p-5 text-warn-ink shadow-sm">
      <h2 className="flex items-center gap-2 text-[0.9375rem] font-bold">
        <Image src="/icons/message.svg" alt="" width={16} height={16} />
        {title}
      </h2>
      <ul className="mt-2.5 space-y-2.5 text-sm">
        {tips.map((tip) => (
          <li key={tip} className="flex gap-2">
            <Image
              src="/icons/check.svg"
              alt=""
              width={14}
              height={14}
              className="mt-0.5 size-3.5"
            />
            {tip}
          </li>
        ))}
      </ul>
    </aside>
  );
}
