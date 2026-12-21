"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { type ColumnDef, createColumnHelper } from "@tanstack/react-table";
import { FeedbackStatusZod, FeedbackTypeZod } from "backend/db";
import {
	ArrowUpRightIcon,
	CheckIcon,
	ChevronDownIcon,
	PlusIcon,
} from "lucide-react";
import Link from "next/link";
import { sileo as toast } from "sileo";
import { getRelateTime } from "utils";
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
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { api, refetchAPIs } from "@/hooks/api";
import { useDataTable } from "@/hooks/use-data-table";
import type { API_Returns } from "@/lib/api";
import type { DataTableFeatures } from "@/lib/data-table-features";

type FeedbackRecord = API_Returns["feedback"]["list"][number];

const statusBadge: Record<
	(typeof FeedbackStatusZod.options)[number],
	"success" | "warning" | "outline"
> = {
	pending: "warning",
	resolved: "success",
	unresolvable: "outline",
};

const typeOptions = FeedbackTypeZod.options.map((type) => ({
	value: type,
	label: type,
}));

const statusOptions = FeedbackStatusZod.options.map((status) => ({
	value: status,
	label: status,
}));

function FeedbackStatusDropdown({ feedback }: { feedback: FeedbackRecord }) {
	const { mutate, isPending } = useMutation(
		api.feedback.resolve.mutationOptions({
			onSuccess: () => {
				refetchAPIs([
					api.feedback.list.queryKey(),
					api.feedback.get.queryKey({ input: { id: feedback.id } }),
				]);
				toast.success({ title: "Status updated" });
			},
			onError: (error) =>
				toast.error({
					title: error.message || "Failed to update status",
				}),
		}),
	);

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Badge variant={statusBadge[feedback.status]} asChild>
					<button type="button" disabled={isPending}>
						{isPending ? <Spinner /> : null}
						{feedback.status}
						<ChevronDownIcon />
					</button>
				</Badge>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="start">
				{FeedbackStatusZod.options.map((status) => (
					<DropdownMenuItem
						key={status}
						disabled={isPending || status === feedback.status}
						onClick={() => mutate({ id: feedback.id, status })}
					>
						{status === feedback.status && <CheckIcon />}
						{status}
					</DropdownMenuItem>
				))}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

const columnHelper = createColumnHelper<DataTableFeatures, FeedbackRecord>();

const columns: ColumnDef<DataTableFeatures, FeedbackRecord>[] =
	columnHelper.columns([
		columnHelper.display({
			id: "visit",
			header: "Visit",
			enableSorting: false,
			enableHiding: false,
			cell: ({ row }) => (
				<Button variant="outline" size="icon-sm" asChild>
					<Link href={`/feedbacks/${row.original.id}` as "/"}>
						<ArrowUpRightIcon />
						<span className="sr-only">Visit</span>
					</Link>
				</Button>
			),
		}),
		columnHelper.accessor((row) => row.user?.name, {
			id: "user",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="From" />
			),
			enableColumnFilter: true,
			enableSorting: true,
			meta: { label: "From", placeholder: "Search users...", variant: "text" },
			cell: ({ row }) => {
				const user = row.original.user;
				if (!user) {
					return <Badge variant="outline">Anonymous</Badge>;
				}

				return (
					<Button variant="link" asChild>
						<Link href={`/users/${user.id}` as "/"}>{user.name}</Link>
					</Button>
				);
			},
		}),
		columnHelper.accessor("content", {
			id: "content",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Content" />
			),
			enableColumnFilter: true,
			enableSorting: false,
			meta: {
				label: "Content",
				placeholder: "Search feedback...",
				variant: "text",
			},
			cell: ({ row }) => (
				<Button variant="link" asChild>
					<Link href={`/feedbacks/${row.original.id}` as "/"}>
						<span className="line-clamp-2 max-w-md whitespace-normal">
							{row.original.content}
						</span>
					</Link>
				</Button>
			),
		}),
		columnHelper.accessor("type", {
			id: "type",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Type" />
			),
			enableColumnFilter: true,
			enableSorting: true,
			meta: { label: "Type", variant: "multiSelect", options: typeOptions },
			cell: ({ getValue }) => <Badge variant="outline">{getValue()}</Badge>,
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
				options: statusOptions,
			},
			cell: ({ row }) => <FeedbackStatusDropdown feedback={row.original} />,
		}),
		columnHelper.accessor("ref", {
			id: "ref",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Reference" />
			),
			enableColumnFilter: false,
			enableSorting: false,
			cell: ({ getValue }) => getValue() ?? null,
		}),
		columnHelper.accessor("createdAt", {
			id: "createdAt",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Submitted" />
			),
			enableColumnFilter: false,
			enableSorting: true,
			cell: ({ getValue }) => `${getRelateTime(new Date(getValue()))} ago`,
		}),
	]);

export default function Page() {
	const { data = [], isPending } = useQuery(api.feedback.list.queryOptions());

	const { table } = useDataTable({
		data,
		columns,
		mode: "client",
		initialState: {
			sorting: [{ id: "createdAt", desc: true }],
			pagination: { pageIndex: 0, pageSize: 10 },
		},
		getRowId: (row) => row.id,
	});

	return (
		<Frame>
			<FrameHeader>
				<FrameTitle>Feedbacks</FrameTitle>
				<FrameDescription>
					Reports and feedback submitted from calls and the dashboard
				</FrameDescription>
				<FrameActions>
					<ButtonGroup>
						{isPending && (
							<Button variant="outline" size="icon" disabled>
								<Spinner />
							</Button>
						)}
						<Button asChild>
							<Link href="/feedbacks/new">
								<PlusIcon />
								Create Feedback
							</Link>
						</Button>
					</ButtonGroup>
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
