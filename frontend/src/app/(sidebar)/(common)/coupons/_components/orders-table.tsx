"use client";

import { type ColumnDef, createColumnHelper } from "@tanstack/react-table";
import { OrderStatuses } from "backend/config";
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

type OrderRecord = API_Returns["core"]["coupon"]["usage"]["orders"][number];

const statusFilterOptions = OrderStatuses.map((value) => ({
	label: value.charAt(0).toUpperCase() + value.slice(1),
	value,
}));

const statusVariant: Record<
	OrderRecord["status"],
	"default" | "secondary" | "destructive" | "outline"
> = {
	paid: "default",
	pending: "secondary",
	failed: "destructive",
	expired: "outline",
};

const money = (order: OrderRecord, value: number) =>
	`${getCurrencySymbol(order.currency)}${value.toLocaleString()}`;

const columnHelper = createColumnHelper<DataTableFeatures, OrderRecord>();

const columns: ColumnDef<DataTableFeatures, OrderRecord>[] =
	columnHelper.columns([
		columnHelper.accessor("id", {
			id: "id",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Payment ID" />
			),
			cell: ({ getValue }) => (
				<Button variant="link" className="h-auto p-0" asChild>
					<Link href={`/courses/payments/${getValue()}` as "/"}>
						{getValue()}
					</Link>
				</Button>
			),
		}),
		columnHelper.accessor("name", {
			id: "name",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Buyer" />
			),
			cell: ({ row }) => (
				<>
					{row.original.name}
					<span className="block text-muted-foreground text-sm">
						{row.original.email}
					</span>
					<span className="block text-muted-foreground text-sm">
						{row.original.phoneNumber}
					</span>
				</>
			),
		}),
		columnHelper.accessor("status", {
			id: "status",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Status" />
			),
			enableColumnFilter: true,
			meta: {
				label: "Status",
				variant: "multiSelect",
				options: statusFilterOptions,
			},
			cell: ({ row, getValue }) => {
				const paidAt = row.original.paidAt
					? new Date(row.original.paidAt)
					: undefined;

				return (
					<>
						<Badge variant={statusVariant[getValue()]}>
							{getValue().charAt(0).toUpperCase() + getValue().slice(1)}
						</Badge>
						{paidAt && (
							<Tooltip>
								<TooltipTrigger asChild>
									<span className="block text-muted-foreground text-sm">
										{getRelateTime(paidAt)} ago
									</span>
								</TooltipTrigger>
								<TooltipContent>
									{format(paidAt, "MMM d, yyyy h:mm a")}
								</TooltipContent>
							</Tooltip>
						)}
					</>
				);
			},
		}),
		columnHelper.accessor("subtotal", {
			id: "subtotal",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Subtotal" />
			),
			cell: ({ row }) => money(row.original, row.original.subtotal),
		}),
		columnHelper.accessor("discount", {
			id: "discount",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Discount" />
			),
			cell: ({ row }) => money(row.original, row.original.discount),
		}),
		columnHelper.accessor("amount", {
			id: "amount",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Paid" />
			),
			cell: ({ row }) => money(row.original, row.original.amount),
		}),
		columnHelper.accessor("createdAt", {
			id: "createdAt",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Created" />
			),
			cell: ({ row }) => (
				<Tooltip>
					<TooltipTrigger asChild>
						<span>{getRelateTime(row.original.createdAt)} ago</span>
					</TooltipTrigger>
					<TooltipContent>
						{format(row.original.createdAt, "MMM d, yyyy h:mm a")}
					</TooltipContent>
				</Tooltip>
			),
		}),
	]);

export function OrdersTable({ orders }: { orders: OrderRecord[] }) {
	const { table } = useDataTable({
		data: orders,
		columns,
		mode: "client",
		initialState: {
			sorting: [{ id: "createdAt", desc: true }],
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
