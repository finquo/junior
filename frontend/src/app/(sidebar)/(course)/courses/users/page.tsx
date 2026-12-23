"use client";

import { useQuery } from "@tanstack/react-query";
import {
	columns,
	columnVisibility,
} from "@/app/(sidebar)/(common)/students/page";
import { DataTable } from "@/components/data-table/data-table";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import {
	Frame,
	FrameDescription,
	FrameHeader,
	FramePanel,
	FrameTitle,
} from "@/components/reui/frame";
import { api } from "@/hooks/api";
import { useDataTable } from "@/hooks/use-data-table";

export default function Page() {
	const { data = [] } = useQuery(api.core.student.listEnrolled.queryOptions());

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
		<Frame>
			<FrameHeader>
				<FrameTitle>Course Students</FrameTitle>
				<FrameDescription>
					Students enrolled in at least one course
				</FrameDescription>
			</FrameHeader>
			<FramePanel>
				<DataTable table={table}>
					<DataTableToolbar table={table} />
				</DataTable>
			</FramePanel>
		</Frame>
	);
}
