"use client";

import { useQuery } from "@tanstack/react-query";
import { type ColumnDef, createColumnHelper } from "@tanstack/react-table";
import {
	ExternalLinkIcon,
	EyeIcon,
	MoreHorizontalIcon,
	PenIcon,
	PlusIcon,
	TrashIcon,
} from "lucide-react";
import Link from "next/link";
import { getRelateTime } from "utils";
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
import {
	DropdownMenu,
	DropdownMenuActionItem,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/hooks/api";
import { useDataTable } from "@/hooks/use-data-table";
import type { API_Returns } from "@/lib/api";
import type { DataTableFeatures } from "@/lib/data-table-features";
import { DeleteCouponDialog } from "./_components/delete-dialog";

type CouponRecord = API_Returns["core"]["coupon"]["list"][number];

const columnHelper = createColumnHelper<DataTableFeatures, CouponRecord>();

const columns: ColumnDef<DataTableFeatures, CouponRecord>[] =
	columnHelper.columns([
		columnHelper.accessor("code", {
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Code" />
			),
			cell: ({ row }) => (
				<div className="flex items-center gap-2">
					<ButtonGroup>
						<CopyButton
							text={() => row.original.code}
							label="coupon code"
							variant="outline"
							size="icon-sm"
						/>
						<Button variant="outline" size="icon-sm" asChild>
							<Link
								href={
									`/purchase/courses?coupon=${encodeURIComponent(row.original.code)}` as "/"
								}
								target="_blank"
								rel="noreferrer"
							>
								<ExternalLinkIcon />
								<span className="sr-only">
									Open purchase page with {row.original.code}
								</span>
							</Link>
						</Button>
					</ButtonGroup>
					<Button variant="link" className="h-auto p-0 font-mono" asChild>
						<Link href={`/coupons/${row.original.id}` as "/"}>
							{row.original.code}
						</Link>
					</Button>
				</div>
			),
		}),
		columnHelper.display({
			id: "details",
			header: "Title",
			cell: ({ row }) => (
				<div className="max-w-64">
					<span className="block font-medium">{row.original.title ?? "-"}</span>
					{row.original.description && (
						<span className="block truncate text-muted-foreground text-sm">
							{row.original.description}
						</span>
					)}
				</div>
			),
		}),
		columnHelper.accessor("percentage", {
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Discount" />
			),
			cell: ({ row }) => `${row.original.percentage}%`,
		}),
		columnHelper.display({
			id: "uses",
			header: "Uses",
			cell: ({ row }) =>
				`${row.original.usedCount} / ${row.original.maxUses ?? "∞"}`,
		}),
		columnHelper.accessor("maxUsesPerUser", {
			header: "Per buyer",
			cell: ({ row }) => row.original.maxUsesPerUser ?? "∞",
		}),
		columnHelper.display({
			id: "files",
			header: "Files",
			cell: ({ row }) => row.original.assets.length || "-",
		}),
		columnHelper.accessor("expiresAt", {
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Expires" />
			),
			cell: ({ row }) => {
				const expiresAt = row.original.expiresAt;
				if (!expiresAt) return <Badge variant="outline">Never</Badge>;
				return expiresAt > new Date()
					? `in ${getRelateTime(expiresAt)}`
					: `${getRelateTime(expiresAt)} ago`;
			},
		}),
		columnHelper.accessor("active", {
			header: "Status",
			cell: ({ row }) => (
				<Badge variant={row.original.active ? "default" : "secondary"}>
					{row.original.active ? "Active" : "Off"}
				</Badge>
			),
		}),
		columnHelper.display({
			id: "actions",
			header: "",
			enableHiding: false,
			cell: ({ row }) => (
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<Button variant="outline" size="icon-sm">
							<MoreHorizontalIcon />
						</Button>
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end">
						<DropdownMenuItem asChild>
							<Link href={`/coupons/${row.original.id}` as "/"}>
								<EyeIcon />
								View
							</Link>
						</DropdownMenuItem>
						<DropdownMenuItem asChild>
							<Link href={`/coupons/${row.original.id}/edit` as "/"}>
								<PenIcon />
								Edit
							</Link>
						</DropdownMenuItem>
						<DeleteCouponDialog id={row.original.id}>
							<DropdownMenuActionItem variant="destructive">
								<TrashIcon />
								Delete
							</DropdownMenuActionItem>
						</DeleteCouponDialog>
					</DropdownMenuContent>
				</DropdownMenu>
			),
		}),
	]);

export default function Page() {
	const { data = [], isPending } = useQuery(
		api.core.coupon.list.queryOptions(),
	);

	const { table } = useDataTable({
		data,
		columns,
		mode: "client",
		initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
		getRowId: (row) => row.id,
	});

	return (
		<Frame>
			<FrameHeader>
				<FrameTitle>Coupons</FrameTitle>
				<FrameDescription>Discount codes for course purchases</FrameDescription>
				<FrameActions>
					{isPending && (
						<Button variant="outline" size="icon" disabled>
							<Spinner />
						</Button>
					)}
					<Button asChild size="sm">
						<Link href={"/coupons/new" as "/"}>
							<PlusIcon />
							New coupon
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
