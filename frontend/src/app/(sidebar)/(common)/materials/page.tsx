"use client";

import { useQuery } from "@tanstack/react-query";
import { type ColumnDef, createColumnHelper } from "@tanstack/react-table";
import { OrderStatusZod } from "backend/db";
import {
	ArrowUpRightIcon,
	MoreHorizontalIcon,
	PenIcon,
	PlusIcon,
} from "lucide-react";
import Link from "next/link";
import { getRelateTime } from "utils";

import { BadgeGroup } from "@/components/custom/badge-group";
import { DataTable } from "@/components/data-table/data-table";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { FetchProgram } from "@/components/program";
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
import { DrawerTrigger } from "@/components/ui/drawer";
import {
	DropdownMenu,
	DropdownMenuActionItem,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/hooks/api";
import { useAuth } from "@/hooks/auth";
import { FetchLesson } from "@/hooks/lesson";
import { useHasRole } from "@/hooks/role";
import { useDataTable } from "@/hooks/use-data-table";
import type { API_Returns } from "@/lib/api";
import type { DataTableFeatures } from "@/lib/data-table-features";
import { snakeToTitleCase } from "@/lib/utils";
import { EditMaterialDrawer } from "./_components/edit-drawer";
import { MaterialTrackingId } from "./_components/tracking-id";

type MaterialRecord = API_Returns["core"]["material"]["list"][number];

const orderOptions = OrderStatusZod.options.map((value) => ({
	label: snakeToTitleCase(value) ?? value,
	value,
}));

function MaterialActions({ material }: { material: MaterialRecord }) {
	const isAdmin = useHasRole("admin");
	const { data: user } = useAuth();
	const canEdit = isAdmin || material.schedulerId === user?.id;

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button variant="outline" size="icon-sm">
					<MoreHorizontalIcon />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end">
				<DropdownMenuItem asChild>
					<Link href={`/materials/${material.id}` as "/"}>
						<ArrowUpRightIcon />
						View Material
					</Link>
				</DropdownMenuItem>
				{canEdit && (
					<EditMaterialDrawer material={material}>
						<DrawerTrigger asChild>
							<DropdownMenuActionItem>
								<PenIcon />
								Edit Material
							</DropdownMenuActionItem>
						</DrawerTrigger>
					</EditMaterialDrawer>
				)}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

const columnHelper = createColumnHelper<DataTableFeatures, MaterialRecord>();

const columns: ColumnDef<DataTableFeatures, MaterialRecord>[] =
	columnHelper.columns([
		columnHelper.accessor("name", {
			id: "name",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Material" />
			),
			enableColumnFilter: true,
			enableSorting: true,
			meta: {
				label: "Material",
				placeholder: "Search materials...",
				variant: "text",
			},
			cell: ({ row }) => (
				<Button variant="link" asChild>
					<Link href={`/materials/${row.original.id}` as "/"}>
						{row.original.name}
					</Link>
				</Button>
			),
		}),
		columnHelper.display({
			id: "student",
			header: () => "Student",
			enableSorting: false,
			cell: ({ row }) => {
				const student = row.original.student;
				if (!student) return <Badge variant="outline">Not Assigned</Badge>;
				return (
					<Button variant="link" asChild>
						<Link href={`/students/${student.id}` as "/"}>
							{student.user?.name}
						</Link>
					</Button>
				);
			},
		}),
		columnHelper.display({
			id: "program",
			header: () => "Program",
			enableSorting: false,
			cell: ({ row }) => {
				const student = row.original.student;
				const programId =
					student && "program" in student ? student.program : null;
				if (!programId) return <Badge variant="outline">Not Assigned</Badge>;
				return (
					<FetchProgram
						id={programId as string}
						isPending={<Skeleton className="h-4 w-24" />}
					>
						{(program) => (
							<Button variant="link" asChild>
								<Link href={`/programs/${program.id}` as "/"}>
									{program.name}
								</Link>
							</Button>
						)}
					</FetchProgram>
				);
			},
		}),
		columnHelper.display({
			id: "lessons",
			header: () => "Lessons",
			enableSorting: false,
			cell: ({ row }) => (
				<BadgeGroup>
					{row.original.lessons.map((lessonId) => (
						<FetchLesson
							key={lessonId}
							id={lessonId}
							isPending={<Skeleton className="h-4 w-16" />}
						>
							{(lesson) => <Badge variant="secondary">{lesson.name}</Badge>}
						</FetchLesson>
					))}
				</BadgeGroup>
			),
		}),
		columnHelper.accessor("order", {
			id: "order",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Order" />
			),
			enableColumnFilter: true,
			enableSorting: true,
			meta: {
				label: "Order",
				variant: "multiSelect",
				options: orderOptions,
			},
			cell: ({ getValue }) => (
				<Badge variant="outline">{snakeToTitleCase(getValue())}</Badge>
			),
		}),
		columnHelper.accessor("trackingId", {
			id: "trackingId",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Tracking ID" />
			),
			enableSorting: true,
			cell: ({ getValue }) => (
				<MaterialTrackingId trackingId={getValue()} />
			),
		}),
		columnHelper.display({
			id: "scheduler",
			header: () => "Scheduler",
			enableSorting: false,
			cell: ({ row }) => {
				const scheduler = row.original.scheduler;
				if (!scheduler) return <Badge variant="outline">Not Assigned</Badge>;
				return (
					<Button variant="link" asChild>
						<Link href={`/schedulers/${scheduler.id}` as "/"}>
							{scheduler.user?.name}
						</Link>
					</Button>
				);
			},
		}),
		columnHelper.accessor("id", {
			id: "id",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Material ID" />
			),
			enableSorting: true,
			cell: ({ getValue }) => {
				const id = getValue();
				return (
					<Button variant="link" asChild>
						<Link href={`/materials/${id}` as "/"}>{id}</Link>
					</Button>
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
			cell: ({ row }) => <MaterialActions material={row.original} />,
		}),
	]);

export default function Page() {
	const { data = [], isPending } = useQuery(
		api.core.material.list.queryOptions(),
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
				<FrameTitle>Materials</FrameTitle>
				<FrameDescription>
					Manage student material orders, lessons, and shipping
				</FrameDescription>
				<FrameActions>
					<ButtonGroup>
						{isPending && (
							<Button variant="outline" size="icon" disabled>
								<Spinner />
							</Button>
						)}
						<Button asChild>
							<Link href={"/materials/new" as "/"}>
								<PlusIcon />
								Create Material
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
