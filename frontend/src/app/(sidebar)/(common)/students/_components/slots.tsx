"use client";

import { useQuery } from "@tanstack/react-query";
import { type ColumnDef, createColumnHelper } from "@tanstack/react-table";
import {
	ArrowUpRightIcon,
	MoreHorizontalIcon,
	PlusIcon,
	UserIcon,
	VideoIcon,
} from "lucide-react";
import Link from "next/link";
import { getRangeTime } from "utils";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	Item,
	ItemContent,
	ItemDescription,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/hooks/api";
import { FetchLesson } from "@/hooks/lesson";
import { useDataTable } from "@/hooks/use-data-table";
import { FetchUser } from "@/hooks/user";
import type { API_Returns } from "@/lib/api";
import type { DataTableFeatures } from "@/lib/data-table-features";
import { snakeToTitleCase } from "@/lib/utils";

type SlotRecord = API_Returns["core"]["student"]["getSlots"][number];

const statusOptions = [
	{ label: "Scheduled", value: "scheduled" },
	{ label: "Started", value: "started" },
	{ label: "Rescheduled", value: "rescheduled" },
	{ label: "Request Reschedule", value: "request_reschedule" },
	{ label: "Attended", value: "attended" },
];

const statusVariantMap: Record<
	string,
	"info" | "success" | "warning" | "destructive" | "secondary"
> = {
	scheduled: "info",
	started: "success",
	rescheduled: "warning",
	request_reschedule: "destructive",
	attended: "secondary",
};

function UserCellSkeleton() {
	return (
		<Item>
			<ItemMedia>
				<Skeleton className="size-8 rounded-full" />
			</ItemMedia>
			<ItemContent>
				<Skeleton className="h-4 w-24" />
				<Skeleton className="h-3 w-32" />
			</ItemContent>
		</Item>
	);
}

function SlotActions({ slot }: { slot: SlotRecord }) {
	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button variant="outline" size="icon-sm">
					<MoreHorizontalIcon />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end">
				<DropdownMenuItem asChild>
					<Link href={`/slots/${slot.id}` as "/"}>
						<ArrowUpRightIcon />
						View Session
					</Link>
				</DropdownMenuItem>
				<DropdownMenuItem asChild>
					<a href={`/call/${slot.id}`} target="_blank" rel="noreferrer">
						<VideoIcon />
						Open Call
					</a>
				</DropdownMenuItem>
				{slot.teacherId && (
					<DropdownMenuItem asChild>
						<Link href={`/teachers/${slot.teacherId}` as "/"}>
							<UserIcon />
							View Teacher
						</Link>
					</DropdownMenuItem>
				)}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

const columnHelper = createColumnHelper<DataTableFeatures, SlotRecord>();

const columns: ColumnDef<DataTableFeatures, SlotRecord>[] =
	columnHelper.columns([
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
			cell: ({ row, getValue }) => {
				const status = getValue();
				const variant = statusVariantMap[status] ?? "secondary";
				return (
					<Link href={`/slots/${row.original.id}` as "/"}>
						<Badge variant={variant}>{snakeToTitleCase(status)}</Badge>
					</Link>
				);
			},
		}),
		columnHelper.accessor("startTime", {
			id: "startTime",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Date" />
			),
			enableSorting: true,
			cell: ({ getValue }) => new Date(getValue()).toLocaleDateString(),
		}),
		columnHelper.display({
			id: "duration",
			header: "Duration",
			cell: ({ row }) =>
				getRangeTime(
					new Date(row.original.startTime),
					new Date(row.original.expectedEndTime),
				),
		}),
		columnHelper.display({
			id: "teacher",
			header: "Teacher",
			cell: ({ row }) => {
				const teacherId = row.original.teacherId;
				if (!teacherId) {
					return <Badge variant="outline">Not Assigned</Badge>;
				}
				return (
					<FetchUser id={teacherId} isPending={<UserCellSkeleton />}>
						{(user) => (
							<Button variant="link" asChild className="h-auto p-0">
								<Link href={`/teachers/${teacherId}` as "/"}>
									<Item>
										<ItemMedia>
											<Avatar size="sm">
												<AvatarImage
													src={user.image ?? undefined}
													alt={user.name}
												/>
												<AvatarFallback>{user.name?.[0] ?? "T"}</AvatarFallback>
											</Avatar>
										</ItemMedia>
										<ItemContent>
											<ItemTitle>{user.name}</ItemTitle>
											<ItemDescription>{user.email}</ItemDescription>
										</ItemContent>
									</Item>
								</Link>
							</Button>
						)}
					</FetchUser>
				);
			},
		}),
		columnHelper.display({
			id: "lesson",
			header: "Lesson",
			cell: ({ row }) => {
				const lessonId = row.original.lessonId;
				if (!lessonId) {
					return <Badge variant="outline">Not Assigned</Badge>;
				}
				return (
					<FetchLesson
						id={lessonId}
						isPending={<Skeleton className="h-4 w-24" />}
					>
						{(lesson) => (
							<Button variant="link" asChild className="h-auto p-0">
								<Link href={`/lessons/${lessonId}` as "/"}>{lesson.name}</Link>
							</Button>
						)}
					</FetchLesson>
				);
			},
		}),
		columnHelper.accessor("meetingLink", {
			id: "meetingLink",
			header: "Meeting",
			cell: ({ getValue }) => {
				const link = getValue();
				if (!link) return null;
				return (
					<Button variant="link" asChild>
						<a href={link} target="_blank" rel="noreferrer">
							Join
						</a>
					</Button>
				);
			},
		}),
		columnHelper.display({
			id: "actions",
			header: "Actions",
			enableSorting: false,
			enableHiding: false,
			cell: ({ row }) => <SlotActions slot={row.original} />,
		}),
	]);

export function StudentSlots({ studentId }: { studentId: string }) {
	const { data = [], isPending } = useQuery(
		api.core.student.getSlots.queryOptions({ input: { id: studentId } }),
	);

	const { table } = useDataTable({
		data,
		columns,
		mode: "client",
		initialState: {
			sorting: [{ id: "startTime", desc: true }],
			pagination: { pageIndex: 0, pageSize: 10 },
		},
		getRowId: (row) => row.id,
	});

	return (
		<Frame>
			<FrameHeader>
				<FrameTitle>Slots</FrameTitle>
				<FrameDescription>
					All scheduled and past sessions for this student.
				</FrameDescription>
				<FrameActions>
					<ButtonGroup>
						{isPending && (
							<Button variant="outline" size="icon-sm" disabled>
								<Spinner />
							</Button>
						)}
						<Button size="sm" asChild>
							<Link
								href={{
									pathname: "/slots/new",
									query: { studentId },
								}}
							>
								<PlusIcon />
								Schedule Session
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
