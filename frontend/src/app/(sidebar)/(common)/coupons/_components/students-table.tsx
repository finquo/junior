"use client";

import { type ColumnDef, createColumnHelper } from "@tanstack/react-table";
import { format } from "date-fns";
import Link from "next/link";
import { getCurrencySymbol, getRelateTime } from "utils";
import { DataTable } from "@/components/data-table/data-table";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { useDataTable } from "@/hooks/use-data-table";
import type { API_Returns } from "@/lib/api";
import type { DataTableFeatures } from "@/lib/data-table-features";

type StudentRecord = API_Returns["core"]["coupon"]["usage"]["students"][number];

const columnHelper = createColumnHelper<DataTableFeatures, StudentRecord>();

const columns: ColumnDef<DataTableFeatures, StudentRecord>[] =
	columnHelper.columns([
		columnHelper.accessor("name", {
			id: "name",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Student" />
			),
			cell: ({ row }) => (
				<>
					<Button variant="link" className="h-auto p-0" asChild>
						<Link href={`/students/${row.original.id}` as "/"}>
							{row.original.name}
						</Link>
					</Button>
					<span className="block text-muted-foreground text-sm">
						{row.original.email}
					</span>
					<span className="block text-muted-foreground text-sm">
						{row.original.phoneNumber}
					</span>
				</>
			),
		}),
		columnHelper.display({
			id: "courses",
			header: "Courses",
			cell: ({ row }) => (
				<div className="flex flex-wrap gap-1">
					{row.original.courses.map((course) => (
						<Badge key={course} variant="outline">
							{course}
						</Badge>
					))}
				</div>
			),
		}),
		columnHelper.accessor("amount", {
			id: "amount",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Paid" />
			),
			cell: ({ row }) =>
				`${getCurrencySymbol(row.original.currency)}${row.original.amount.toLocaleString()}`,
		}),
		columnHelper.accessor("enrolledAt", {
			id: "enrolledAt",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Enrolled" />
			),
			cell: ({ row }) => (
				<Tooltip>
					<TooltipTrigger asChild>
						<span>{getRelateTime(row.original.enrolledAt)} ago</span>
					</TooltipTrigger>
					<TooltipContent>
						{format(row.original.enrolledAt, "MMM d, yyyy h:mm a")}
					</TooltipContent>
				</Tooltip>
			),
		}),
	]);

export function StudentsTable({ students }: { students: StudentRecord[] }) {
	const { table } = useDataTable({
		data: students,
		columns,
		mode: "client",
		initialState: {
			sorting: [{ id: "enrolledAt", desc: true }],
			pagination: { pageIndex: 0, pageSize: 10 },
		},
		getRowId: (row) => row.id,
	});

	return (
		<DataTable table={table}>
			<DataTableToolbar table={table} />
		</DataTable>
	);
}
