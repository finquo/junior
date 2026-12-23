"use client";

import { useQuery } from "@tanstack/react-query";
import {
	columns,
	columnVisibility,
} from "@/app/(sidebar)/(common)/students/page";
import { DataTable } from "@/components/data-table/data-table";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { api } from "@/hooks/api";
import { useDataTable } from "@/hooks/use-data-table";

export function CourseStudents({ courseId }: { courseId: string }) {
	const { data = [] } = useQuery(
		api.core.student.listEnrolled.queryOptions({ input: { courseId } }),
	);

	const { table } = useDataTable({
		data,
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
