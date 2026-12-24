"use client";

import { useQuery } from "@tanstack/react-query";
import { type ColumnDef, createColumnHelper } from "@tanstack/react-table";
import { OrderStatuses } from "backend/config";
import { format } from "date-fns";
import { ArrowUpRightIcon, MoreHorizontalIcon } from "lucide-react";
import Link from "next/link";
import { getCurrencySymbol, getRelateTime } from "utils";
import { CopyButton } from "@/components/copy";
import { DataTable } from "@/components/data-table/data-table";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import {
	Frame,
	FrameActions,
	FrameDescription,
	FrameHeader,
	FramePanel,
	FrameTitle,
} from "@/components/reui/frame";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/hooks/api";
import { useDataTable } from "@/hooks/use-data-table";
import type { API_Returns } from "@/lib/api";
import type { DataTableFeatures } from "@/lib/data-table-features";

type PurchaseOrderRecord = API_Returns["core"]["purchaseOrder"]["list"][number];

const statusFilterOptions = OrderStatuses.map((value) => ({
	label: value.charAt(0).toUpperCase() + value.slice(1),
	value,
}));

const statusVariant: Record<
	PurchaseOrderRecord["status"],
	"default" | "secondary" | "destructive" | "outline"
> = {
	paid: "default",
	pending: "secondary",
	failed: "destructive",
	expired: "outline",
};

function OrderActions({ order }: { order: PurchaseOrderRecord }) {
	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button variant="outline" size="icon-sm">
					<MoreHorizontalIcon />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end">
				<DropdownMenuItem asChild>
					<Link href={`/courses/payments/${order.id}` as "/"}>
						<ArrowUpRightIcon />
						View Order
					</Link>
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

const columnHelper = createColumnHelper<
	DataTableFeatures,
	PurchaseOrderRecord
>();

const columns: ColumnDef<DataTableFeatures, PurchaseOrderRecord>[] =
	columnHelper.columns([
		columnHelper.accessor("id", {
			id: "id",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Order ID" />
			),
			enableSorting: true,
			cell: ({ getValue }) => {
				const id = getValue();
				if (!id) return null;
				return (
					<Button variant="link" asChild>
						<Link href={`/courses/payments/${id}` as "/"}>{id}</Link>
					</Button>
				);
			},
		}),
		columnHelper.accessor("name", {
			id: "name",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Buyer" />
			),
			enableSorting: true,
			cell: ({ row }) => (
				<div className="flex flex-col">
					<Link
						href={`/courses/payments/${row.original.id}` as "/"}
						className="font-medium underline-offset-4 hover:underline"
					>
						{row.original.name}
					</Link>
					<span className="text-muted-foreground text-sm">
						{row.original.email}
					</span>
					<span className="text-muted-foreground text-sm">
						{row.original.phoneNumber}
					</span>
				</div>
			),
		}),
		columnHelper.accessor("status", {
			id: "status",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Status" />
			),
			enableColumnFilter: true,
			enableSorting: true,
			meta: {
				label: "Status",
				variant: "multiSelect",
				options: statusFilterOptions,
			},
			cell: ({ getValue }) => {
				const status = getValue();
				return (
					<Badge variant={statusVariant[status]}>
						{status.charAt(0).toUpperCase() + status.slice(1)}
					</Badge>
				);
			},
		}),
		columnHelper.accessor("amount", {
			id: "amount",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Amount" />
			),
			enableSorting: true,
			cell: ({ row }) =>
				`${getCurrencySymbol(row.original.currency)}${row.original.amount.toLocaleString()}`,
		}),
		columnHelper.display({
			id: "courses",
			header: "Courses",
			cell: ({ row }) => (
				<div className="flex flex-col gap-2">
					{row.original.courses.map((course) => {
						const price = course.courseInfo?.price?.[row.original.currency];
						return (
							<div key={course.courseId} className="flex flex-col">
								<Button
									variant="link"
									asChild
									className="h-auto justify-start p-0"
								>
									<Link href={`/courses/${course.courseId}` as "/"}>
										{course.courseInfo?.name ?? course.courseId}
									</Link>
								</Button>
								<span className="text-muted-foreground text-xs">
									{course.courseId}
								</span>
								<span className="text-muted-foreground text-sm">
									Value{" "}
									{price === undefined
										? "-"
										: `${getCurrencySymbol(row.original.currency)}${price.toLocaleString()}`}{" "}
									· Student {getCurrencySymbol(course.currency)}
									{course.amount.toLocaleString()} · Remaining{" "}
									{getCurrencySymbol(course.currency)}
									{course.remaining.toLocaleString()}
								</span>
							</div>
						);
					})}
				</div>
			),
		}),
		columnHelper.accessor("currency", {
			id: "currency",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Currency" />
			),
			enableSorting: true,
			cell: ({ getValue }) => getValue(),
		}),
		columnHelper.accessor("cfPaymentId", {
			id: "cfPaymentId",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Payment ID" />
			),
			enableSorting: false,
			cell: ({ getValue }) => {
				const paymentId = getValue();
				if (!paymentId) return null;
				return (
					<CopyButton
						text={() => paymentId}
						label="Payment ID"
						variant="ghost"
						size="sm"
					/>
				);
			},
		}),
		columnHelper.accessor("paidAt", {
			id: "paidAt",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Paid On" />
			),
			enableSorting: true,
			cell: ({ getValue }) => {
				const paidAt = getValue();
				if (!paidAt) return null;
				return format(new Date(paidAt), "MMM d, yyyy");
			},
		}),
		columnHelper.accessor("createdAt", {
			id: "createdAt",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Created" />
			),
			enableSorting: true,
			cell: ({ getValue }) => `${getRelateTime(new Date(getValue()))} ago`,
		}),
		columnHelper.display({
			id: "actions",
			header: "Actions",
			enableSorting: false,
			enableHiding: false,
			cell: ({ row }) => <OrderActions order={row.original} />,
		}),
	]);

export default function Page() {
	const { data = [], isPending } = useQuery(
		api.core.purchaseOrder.list.queryOptions({ input: { type: "course" } }),
	);

	const { table } = useDataTable({
		data,
		columns,
		mode: "client",
		initialState: {
			sorting: [{ id: "createdAt", desc: true }],
			pagination: { pageIndex: 0, pageSize: 10 },
			columnVisibility: { id: false },
		},
		getRowId: (row) => row.id,
	});

	return (
		<Frame>
			<FrameHeader>
				<FrameTitle>Course Payments</FrameTitle>
				<FrameDescription>
					Course purchase orders and Cashfree payment statuses
				</FrameDescription>
				<FrameActions>
					{isPending && (
						<Button variant="outline" size="icon" disabled>
							<Spinner />
						</Button>
					)}
				</FrameActions>
			</FrameHeader>
			<FramePanel>
				<DataTable table={table}>
					<DataTableToolbar table={table} />
				</DataTable>
			</FramePanel>
		</Frame>
	);
}
