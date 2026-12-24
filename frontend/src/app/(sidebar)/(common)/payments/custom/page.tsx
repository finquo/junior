"use client";

import { useQuery } from "@tanstack/react-query";
import { type ColumnDef, createColumnHelper } from "@tanstack/react-table";
import { OrderStatuses } from "backend/config";
import { format } from "date-fns";
import {
	ExternalLinkIcon,
	MoreHorizontalIcon,
	PenIcon,
	PlusIcon,
	TrashIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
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
import { ButtonGroup } from "@/components/ui/button-group";
import { Drawer, DrawerTrigger } from "@/components/ui/drawer";
import {
	DropdownMenu,
	DropdownMenuActionItem,
	DropdownMenuContent,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { api } from "@/hooks/api";
import { useDataTable } from "@/hooks/use-data-table";
import type { API_Returns } from "@/lib/api";
import type { DataTableFeatures } from "@/lib/data-table-features";
import { DeletePaymentDialog } from "./_components/delete-dialog";
import { EditPaymentDrawer } from "./_components/edit-drawer";
import { ItemsCell } from "./_components/items-cell";

type PaymentRecord = API_Returns["core"]["purchaseOrder"]["list"][number];

const statusFilterOptions = OrderStatuses.map((value) => ({
	label: value.charAt(0).toUpperCase() + value.slice(1),
	value,
}));

const statusVariant: Record<
	PaymentRecord["status"],
	"default" | "secondary" | "destructive" | "outline"
> = {
	paid: "default",
	pending: "secondary",
	failed: "destructive",
	expired: "outline",
};

function PaymentActions({ order }: { order: PaymentRecord }) {
	const [open, setOpen] = useState(false);
	const paid = order.status === "paid";

	return (
		<Drawer open={open} onOpenChange={setOpen}>
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button variant="outline" size="icon-sm">
						<MoreHorizontalIcon />
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end">
					<DrawerTrigger asChild>
						<DropdownMenuActionItem disabled={paid}>
							<PenIcon />
							Quick Edit
						</DropdownMenuActionItem>
					</DrawerTrigger>
					<DeletePaymentDialog id={order.id}>
						<DropdownMenuActionItem variant="destructive" disabled={paid}>
							<TrashIcon />
							Delete
						</DropdownMenuActionItem>
					</DeletePaymentDialog>
				</DropdownMenuContent>
			</DropdownMenu>
			<EditPaymentDrawer order={order} onSaved={() => setOpen(false)} />
		</Drawer>
	);
}

const columnHelper = createColumnHelper<DataTableFeatures, PaymentRecord>();

const columns: ColumnDef<DataTableFeatures, PaymentRecord>[] =
	columnHelper.columns([
		columnHelper.display({
			id: "link",
			header: "Link",
			enableSorting: false,
			enableHiding: false,
			cell: ({ row }) => {
				const link = `${window.location.origin}/payment/custom/${row.original.id}`;
				return (
					<ButtonGroup>
						<CopyButton
							text={() => link}
							label="payment link"
							variant="outline"
							size="icon-sm"
						/>
						<Button variant="outline" size="icon-sm" asChild>
							<a href={link} target="_blank" rel="noreferrer">
								<ExternalLinkIcon />
								<span className="sr-only">Open payment link</span>
							</a>
						</Button>
					</ButtonGroup>
				);
			},
		}),
		columnHelper.accessor("id", {
			id: "id",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Payment ID" />
			),
			enableSorting: true,
			cell: ({ getValue }) => (
				<Button variant="link" asChild>
					<Link href={`/courses/payments/${getValue()}` as "/"}>
						{getValue()}
					</Link>
				</Button>
			),
		}),
		columnHelper.display({
			id: "items",
			header: "Items",
			cell: ({ row }) => <ItemsCell items={row.original.items} />,
		}),
		columnHelper.accessor("name", {
			id: "name",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Buyer" />
			),
			enableSorting: true,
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
			enableSorting: true,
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
		columnHelper.accessor("amount", {
			id: "amount",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Amount" />
			),
			enableSorting: true,
			cell: ({ row }) =>
				`${getCurrencySymbol(row.original.currency)}${row.original.amount.toLocaleString()}`,
		}),
		columnHelper.accessor("expiresAt", {
			id: "expiresAt",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Expires" />
			),
			enableSorting: true,
			cell: ({ getValue }) => {
				const value = getValue();
				if (!value) return <Badge variant="outline">Never</Badge>;
				const expiresAt = new Date(value);
				const relative =
					expiresAt.getTime() > Date.now()
						? `in ${getRelateTime(expiresAt, true)}`
						: `${getRelateTime(expiresAt)} ago`;
				return (
					<Tooltip>
						<TooltipTrigger asChild>
							<span>{relative}</span>
						</TooltipTrigger>
						<TooltipContent>
							{format(expiresAt, "MMM d, yyyy h:mm a")}
						</TooltipContent>
					</Tooltip>
				);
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
			cell: ({ row }) => <PaymentActions order={row.original} />,
		}),
	]);

export default function Page() {
	const { data = [], isPending } = useQuery(
		api.core.purchaseOrder.list.queryOptions({ input: { type: "custom" } }),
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
				<FrameTitle>Custom Payments</FrameTitle>
				<FrameDescription>
					Payment links created for custom amounts
				</FrameDescription>
				<FrameActions>
					{isPending && (
						<Button variant="outline" size="icon" disabled>
							<Spinner />
						</Button>
					)}
					<Button asChild size="sm">
						<Link href={"/payments/custom/new" as "/"}>
							<PlusIcon />
							New link
						</Link>
					</Button>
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
