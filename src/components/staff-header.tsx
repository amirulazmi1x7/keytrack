type Props = {
  title: string;
  subtitle: string;
  /** Controls on the right, such as the desk switcher. */
  children?: React.ReactNode;
};

export function StaffHeader({ title, subtitle, children }: Props) {
  return (
    // z-10 keeps an open menu above the frosted cards below it.
    <header className="relative z-10 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div>
        <h1 className="text-4xl font-bold">{title}</h1>
        <p className="mt-1.5 text-lg text-ink-soft">{subtitle}</p>
      </div>
      {children}
    </header>
  );
}
