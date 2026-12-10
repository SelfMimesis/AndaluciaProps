"use client";
import Link from "next/link";
import { useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  type ColumnDef,
} from "@tanstack/react-table";
import { bulkStatus } from "@/app/(admin)/admin/actions";
import { Button } from "@/components/ui/button";
import type { TableRows } from "@/types/database";
export type ProductRow = Pick<
  TableRows["products"],
  "id" | "name" | "sku" | "status"
>;
const labels: Record<string, string> = {
  draft: "Borrador",
  published: "Publicado",
  archived: "Archivado",
};
const columns: ColumnDef<ProductRow>[] = [
  {
    id: "select",
    header: ({ table }) => (
      <input
        type="checkbox"
        aria-label="Seleccionar esta página"
        checked={table.getIsAllRowsSelected()}
        onChange={table.getToggleAllRowsSelectedHandler()}
      />
    ),
    cell: ({ row }) => (
      <input
        type="checkbox"
        aria-label={"Seleccionar " + row.original.name}
        checked={row.getIsSelected()}
        onChange={row.getToggleSelectedHandler()}
      />
    ),
  },
  {
    accessorKey: "name",
    header: "Producto",
    cell: ({ row }) => (
      <Link className="underline piece-name" title={row.original.name} href={"/admin/productos/" + row.original.id}>
        {row.original.name}
      </Link>
    ),
  },
  { accessorKey: "sku", header: "Referencia" },
  {
    accessorKey: "status",
    header: "Estado",
    cell: ({ row }) => labels[row.original.status],
  },
  {
    id: "copy",
    header: "",
    cell: ({ row }) => (
      <Link href={"/admin/productos/" + row.original.id + "?duplicar=1"}>
        Duplicar
      </Link>
    ),
  },
];
export function ProductsTable({ rows }: { rows: ProductRow[] }) {
  const [selection, set] = useState<Record<string, boolean>>({}),
    [message, note] = useState(""),
    [busy, wait] = useState(false);
  // TanStack Table owns these stateful accessors inside this component.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (p) => p.id,
    state: { rowSelection: selection },
    onRowSelectionChange: set,
  });
  return (
    <>
      <div className="tablewrap">
        <table>
          <thead>
            {table.getHeaderGroups().map((g) => (
              <tr key={g.id}>
                {g.headers.map((h) => (
                  <th key={h.id}>
                    {flexRender(h.column.columnDef.header, h.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((r) => (
              <tr key={r.id}>
                {r.getVisibleCells().map((c) => (
                  <td key={c.id}>
                    {flexRender(c.column.columnDef.cell, c.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form
        className="actions"
        onSubmit={async (e) => {
          e.preventDefault();
          wait(true);
          try {
            note(
              await bulkStatus(
                table.getSelectedRowModel().rows.map((r) => r.id),
                String(new FormData(e.currentTarget).get("status")),
              ),
            );
            set({});
          } finally {
            wait(false);
          }
        }}
      >
        <label>
          Estado de los seleccionados
          <select name="status">
            {Object.entries(labels).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <Button disabled={busy || !table.getSelectedRowModel().rows.length}>
          Aplicar
        </Button>
      </form>
      <p role="status">{message}</p>
    </>
  );
}
