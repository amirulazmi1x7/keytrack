import Image from "next/image";

type Props = {
  /** "error" is for something that went wrong, "warning" for something to know. */
  kind: "error" | "warning";
  title: string;
  children?: React.ReactNode;
};

const styles = {
  error: "border-brand bg-brand-soft",
  warning: "border-warn bg-warn-soft text-warn-ink",
};

export function Notice({ kind, title, children }: Props) {
  return (
    <div
      role={kind === "error" ? "alert" : undefined}
      className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm ${styles[kind]}`}
    >
      <Image
        src={kind === "error" ? "/icons/alert.svg" : "/icons/warning.svg"}
        alt=""
        width={18}
        height={18}
      />
      <div className="min-w-0 flex-1">
        <p className="font-bold">{title}</p>
        {children}
      </div>
    </div>
  );
}
