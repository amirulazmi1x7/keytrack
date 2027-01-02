/** The frosted glass card from the Figma design. Its look is in globals.css. */
export function FrostedCard({
  className = "",
  labelledBy,
  children,
}: {
  className?: string;
  /** The id of the card's heading. */
  labelledBy?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={labelledBy}
      className={`frosted rounded-3xl px-5 ${className}`}
    >
      {children}
    </section>
  );
}
