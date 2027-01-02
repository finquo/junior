"use client";

import { useQuery } from "@tanstack/react-query";
import { type ColumnDef, createColumnHelper } from "@tanstack/react-table";
import {
	ArrowUpRightIcon,
	AudioLinesIcon,
	LinkIcon,
	MoreHorizontalIcon,
	PlusIcon,
	StarIcon,
	UserIcon,
	VideoIcon,
} from "lucide-react";
import Link from "next/link";
import { formatDateTime, getRangeTime, getRelateTime } from "utils";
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
	DropdownMenuActionItem,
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
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { api } from "@/hooks/api";
import { RenderWhenRole, useHasRole } from "@/hooks/role";
import { useDataTable } from "@/hooks/use-data-table";
import { FetchUser } from "@/hooks/user";
import type { API_Returns } from "@/lib/api";
import type { DataTableFeatures } from "@/lib/data-table-features";
import { snakeToTitleCase } from "@/lib/utils";

import { EditMeetingLinkDialog } from "./_components/edit-link";
import { SlotsHeatmap } from "./_components/heatmap";

type SlotRecord = API_Returns["core"]["slot"]["list"][number];

const statusOptions = [
	{ label: "Scheduled", value: "scheduled" },
	{ label: "Started", value: "started" },
	{ label: "Rescheduled", value: "rescheduled" },
	{ label: "Request Reschedule", value: "request_reschedule" },
	{ label: "Attended", value: "attended" },
];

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
				<RenderWhenRole role={["admin", "scheduler", "qa_auditor"]}>
					<DropdownMenuItem asChild>
						<Link href={`/slots/${slot.id}/media` as "/"}>
							<AudioLinesIcon />
							Open Pipeline
						</Link>
					</DropdownMenuItem>
				</RenderWhenRole>
				<DropdownMenuItem asChild>
					<a href={`/call/${slot.id}`} target="_blank" rel="noreferrer">
						<VideoIcon />
						Open Call
					</a>
				</DropdownMenuItem>
				<RenderWhenRole role={["admin", "scheduler"]}>
					<EditMeetingLinkDialog
						slotId={slot.id}
						meetingLink={slot.meetingLink}
					>
						<DropdownMenuActionItem>
							<LinkIcon />
							Edit meeting link
						</DropdownMenuActionItem>
					</EditMeetingLinkDialog>
				</RenderWhenRole>
				{slot.studentId && (
					<DropdownMenuItem asChild>
						<Link href={`/students/${slot.studentId}` as "/"}>
							<UserIcon />
							View Student
						</Link>
					</DropdownMenuItem>
				)}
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
		columnHelper.display({
			id: "session",
			header: "Session",
			enableHiding: false,
			cell: ({ row }) => (
				<ButtonGroup>
					<Button variant="outline" size="icon-sm" asChild>
						<Link href={`/slots/${row.original.id}` as "/"}>
							<ArrowUpRightIcon />
							<span className="sr-only">Open</span>
						</Link>
					</Button>
					<RenderWhenRole role={["admin", "scheduler", "qa_auditor"]}>
						<Button variant="outline" size="icon-sm" asChild>
							<Link href={`/slots/${row.original.id}/media` as "/"}>
								<AudioLinesIcon />
								<span className="sr-only">Open Pipeline</span>
							</Link>
						</Button>
					</RenderWhenRole>
				</ButtonGroup>
			),
		}),
		columnHelper.accessor((row) => row.lesson?.name ?? "", {
			id: "lesson",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Lesson" />
			),
			enableSorting: true,
			cell: ({ row }) => {
				const lesson = row.original.lesson;
				return (
					<Button variant="link" asChild className="h-auto p-0">
						<Link href={`/lessons/${row.original.lessonId}` as "/"}>
							{lesson?.name ?? row.original.lessonId}
						</Link>
					</Button>
				);
			},
		}),
		columnHelper.display({
			id: "student",
			header: "Student",
			cell: ({ row }) => {
				const studentId = row.original.studentId;
				if (!studentId) {
					return <Badge variant="outline">Not Assigned</Badge>;
				}
				return (
					<FetchUser id={studentId} isPending={<UserCellSkeleton />}>
						{(user) => (
							<Button variant="link" asChild className="h-auto p-0">
								<Link href={`/students/${studentId}` as "/"}>
									<Item>
										<ItemMedia>
											<Avatar size="sm">
												<AvatarImage
													src={user.image ?? undefined}
													alt={user.name}
												/>
												<AvatarFallback>{user.name?.[0] ?? "U"}</AvatarFallback>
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
			id: "scheduler",
			header: "Scheduler",
			cell: ({ row }) => {
				const schedulerId = row.original.schedulerId;
				if (!schedulerId) {
					return <Badge variant="outline">Not Assigned</Badge>;
				}
				return (
					<Button variant="link" asChild className="h-auto p-0">
						<Link href={`/schedulers/${schedulerId}` as "/"}>
							<Item>
								<FetchUser id={schedulerId} isPending={<UserCellSkeleton />}>
									{(user) => (
										<>
											<ItemMedia>
												<Avatar size="sm">
													<AvatarImage
														src={user.image ?? undefined}
														alt={user.name}
													/>
													<AvatarFallback>
														{user.name?.[0] ?? "S"}
													</AvatarFallback>
												</Avatar>
											</ItemMedia>
											<ItemContent>
												<ItemTitle>{user.name}</ItemTitle>
												<ItemDescription>{user.email}</ItemDescription>
											</ItemContent>
										</>
									)}
								</FetchUser>
							</Item>
						</Link>
					</Button>
				);
			},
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
			cell: ({ row, getValue }) => {
				const status = getValue();
				const variantMap: Record<
					string,
					"info" | "success" | "warning" | "destructive" | "secondary"
				> = {
					scheduled: "info",
					started: "success",
					rescheduled: "warning",
					request_reschedule: "destructive",
					attended: "secondary",
				};
				const rating = row.original.rating;
				return (
					<div className="flex flex-col items-start gap-1">
						<Link href={`/slots/${row.original.id}` as "/"}>
							<Badge variant={variantMap[status] ?? "secondary"}>
								{snakeToTitleCase(status)}
							</Badge>
						</Link>
						{rating != null && (
							<Badge variant="outline" className="gap-1">
								<StarIcon className="size-3 fill-amber-400 text-amber-400" />
								{rating}/5
							</Badge>
						)}
					</div>
				);
			},
		}),
		columnHelper.accessor("startTime", {
			id: "startTime",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Date" />
			),
			enableSorting: true,
			cell: ({ getValue }) => {
				const date = new Date(getValue());
				const isFuture = date.getTime() > Date.now();
				return (
					<Tooltip>
						<TooltipTrigger asChild>
							<Badge variant="outline" className="cursor-default">
								{isFuture
									? `in ${getRelateTime(date, true)}`
									: `${getRelateTime(date)} ago`}
							</Badge>
						</TooltipTrigger>
						<TooltipContent>{formatDateTime(date)}</TooltipContent>
					</Tooltip>
				);
			},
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
		columnHelper.accessor("createdAt", {
			id: "createdAt",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Created" />
			),
			enableSorting: true,
			cell: ({ getValue }) => {
				const date = new Date(getValue());
				const isFuture = date.getTime() > Date.now();
				return (
					<Tooltip>
						<TooltipTrigger asChild>
							<Badge variant="outline" className="cursor-default">
								{isFuture
									? `in ${getRelateTime(date, true)}`
									: `${getRelateTime(date)} ago`}
							</Badge>
						</TooltipTrigger>
						<TooltipContent>{formatDateTime(date)}</TooltipContent>
					</Tooltip>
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

const nonAdminColumns = columns.filter((column) => column.id !== "scheduler");

export default function Page() {
	const { data = [], isPending } = useQuery(api.core.slot.list.queryOptions());
	const isAdmin = useHasRole("admin");

	const { table } = useDataTable({
		data,
		columns: isAdmin ? columns : nonAdminColumns,
		mode: "client",
		initialState: {
			sorting: [{ id: "startTime", desc: true }],
			pagination: { pageIndex: 0, pageSize: 10 },
			columnVisibility: {
				meetingLink: false,
				createdAt: false,
			},
		},
		getRowId: (row) => row.id,
	});

	return (
		<Frame>
			<FrameHeader>
				<FrameTitle>Sessions & Slots</FrameTitle>
				<FrameDescription>Manage scheduled calendar sessions</FrameDescription>
				<FrameActions>
					<ButtonGroup>
						{isPending && (
							<Button variant="outline" size="icon" disabled>
								<Spinner />
							</Button>
						)}
						<Button asChild>
							<Link href="/slots/new">
								<PlusIcon />
								Create Session
							</Link>
						</Button>
					</ButtonGroup>
				</FrameActions>
			</FrameHeader>
			<FramePanel>
				<SlotsHeatmap slots={data} />
			</FramePanel>
			<FramePanel>
				<DataTable table={table}>
					<DataTableToolbar table={table} />
				</DataTable>
			</FramePanel>
		</Frame>
	);
}
