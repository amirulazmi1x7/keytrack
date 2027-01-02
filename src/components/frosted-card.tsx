/** The frosted glass card from the Figma design. Its look is in globals.css. */
export function FrostedCard({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`frosted rounded-3xl px-5 ${className}`}>
      {children}
    </section>
  );
}
