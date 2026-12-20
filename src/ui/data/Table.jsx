import React from "react";
import { cn } from "../cn";

const ALIGN = { left: "text-left", center: "text-center", right: "text-right" };

export function Table({ columns, data, rowKey = "id", empty = "Chưa có dữ liệu", className }) {
  if (!data || data.length === 0) {
    return <div className={cn("py-10 text-center text-muted", className)}>{empty}</div>;
  }
  return (
    <div className={cn("w-full overflow-x-auto", className)}>
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-line text-muted">
            {columns.map((c) => (
              <th key={c.key} className={cn("px-3 py-2 font-semibold", ALIGN[c.align || "left"])}>{c.title}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <tr key={typeof rowKey === "function" ? rowKey(row, i) : row[rowKey] ?? i} className="border-b border-line">
              {columns.map((c) => (
                <td key={c.key} className={cn("px-3 py-3", ALIGN[c.align || "left"])}>
                  {c.render ? c.render(row, i) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
