// On a narrow screen each row becomes a small block. The roles keep it a table
// for screen readers, which "display: block" would otherwise undo.

type TableProps = { columns: string[]; children: React.ReactNode };

export function ListTable({ columns, children }: TableProps) {
  return (
    <table role="table" className="mt-3 w-full text-left text-sm max-md:block">
      <thead role="rowgroup" className="max-md:sr-only">
        <tr
          role="row"
          className="border-b border-line text-xs text-ink-soft uppercase"
        >
          {columns.map((title) => (
            <th
              key={title}
              role="columnheader"
              scope="col"
              className="pr-4 pb-2 font-semibold"
            >
              {title}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup" className="max-md:block">
        {children}
      </tbody>
    </table>
  );
}

const cell = "py-1 align-top md:py-3.5 md:pr-4";

/** A row that starts with its name, such as a room. */
export function ListRow({
  heading,
  children,
}: {
  heading: string;
  children: React.ReactNode;
}) {
  return (
    <tr
      role="row"
      className="max-md:flex max-md:flex-wrap max-md:gap-x-3 max-md:border-b max-md:border-line max-md:py-3"
    >
      <th
        role="rowheader"
        scope="row"
        className={`${cell} text-[0.9375rem] font-bold`}
      >
        {heading}
      </th>
      {children}
    </tr>
  );
}

export function ListCell({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <td role="cell" className={`${cell} ${className}`}>
      {children}
    </td>
  );
}
