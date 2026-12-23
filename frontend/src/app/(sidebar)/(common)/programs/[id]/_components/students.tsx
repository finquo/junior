"use client";

import {
	columns,
	columnVisibility,
} from "@/app/(sidebar)/(common)/students/page";
import { DataTable } from "@/components/data-table/data-table";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { useDataTable } from "@/hooks/use-data-table";
import type { API_Returns } from "@/lib/api";

export function ProgramStudents({
	students,
}: {
	students: API_Returns["core"]["program"]["students"];
}) {
	const { table } = useDataTable({
		data: students,
		columns,
		mode: "client",
		initialState: {
			sorting: [{ id: "createdAt", desc: true }],
			pagination: { pageIndex: 0, pageSize: 10 },
			columnVisibility,
		},
		getRowId: (row) => row.id,
	});

	return (
		<DataTable table={table}>
			<DataTableToolbar table={table} />
		</DataTable>
	);
}
