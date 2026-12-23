"use client";

import { useQuery } from "@tanstack/react-query";
import { DataTable } from "@/components/data-table/data-table";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { api } from "@/hooks/api";
import { useDataTable } from "@/hooks/use-data-table";
import { columns } from "../../materials/page";

export function StudentMaterials({ studentId }: { studentId: string }) {
	const { data = [] } = useQuery(
		api.core.material.list.queryOptions({ input: { studentId } }),
	);

	const { table } = useDataTable({
		data,
		columns,
		mode: "client",
		initialState: {
			sorting: [{ id: "createdAt", desc: true }],
			pagination: { pageIndex: 0, pageSize: 10 },
			columnVisibility: {
				id: false,
				lessons: false,
				student: false,
				program: false,
			},
		},
		getRowId: (row) => row.id,
	});

	return (
		<DataTable table={table}>
			<DataTableToolbar table={table} />
		</DataTable>
	);
}
