import { useTranslations } from "next-intl";
import { sizeGuide, type SizeGuideKind } from "@/content/size-guide";

/** Measurement table for one kind of garment (used by the size-guide drawer and page). */
export function SizeTable({ kind }: { kind: SizeGuideKind }) {
  const t = useTranslations("sizeGuide");
  const table = sizeGuide[kind];
  return (
    <table className="w-full text-sm tabular-nums">
      <thead>
        <tr className="border-b border-ink text-start">
          <th scope="col" className="py-2 text-start label-caps">
            {t("size")}
          </th>
          {table.columns.map((column) => (
            <th key={column} scope="col" className="py-2 text-end label-caps">
              {t(column)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {table.rows.map((row) => (
          <tr key={row.size} className="border-b border-line">
            <th scope="row" className="py-3 text-start font-medium">
              {row.size}
            </th>
            {table.columns.map((column) => (
              <td key={column} className="py-3 text-end" dir="ltr">
                {(row as Record<string, string>)[column]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
