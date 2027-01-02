"use client";

import { useQuery } from "@tanstack/react-query";
import { type ColumnDef, createColumnHelper } from "@tanstack/react-table";
import {
	ArrowUpRightIcon,
	MoreHorizontalIcon,
	PenIcon,
	PlusIcon,
	WalletIcon,
} from "lucide-react";
import Link from "next/link";
import {
	formatDateTime,
	formatLocaleLabel,
	getCountryName,
	getRelateTime,
} from "utils";
import { DataTable } from "@/components/data-table/data-table";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { ProgramLink } from "@/components/program";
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
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from "@/components/ui/hover-card";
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
import { UserEditDrawer } from "@/components/user-edit-drawer";
import { api } from "@/hooks/api";
import { RenderWhenRole } from "@/hooks/role";
import { useDataTable } from "@/hooks/use-data-table";
import { FetchUser } from "@/hooks/user";
import type { API_Returns } from "@/lib/api";
import type { DataTableFeatures } from "@/lib/data-table-features";
import { EditStudentDrawer } from "./_components/edit-drawer";
import { JoinedChart } from "./_components/joined-chart";

type StudentRecord = API_Returns["core"]["student"]["list"][number];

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

function UserInlineSkeleton() {
	return <Skeleton className="h-4 w-20" />;
}

function StudentActions({ student }: { student: StudentRecord }) {
	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button variant="outline" size="icon-sm">
					<MoreHorizontalIcon />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end">
				<DropdownMenuItem asChild>
					<Link href={`/students/${student.id}` as "/"}>
						<ArrowUpRightIcon />
						View Profile
					</Link>
				</DropdownMenuItem>
				<RenderWhenRole role="admin">
					<DropdownMenuItem asChild>
						<Link href={`/students/${student.id}/payments` as "/"}>
							<WalletIcon />
							Payments
						</Link>
					</DropdownMenuItem>
				</RenderWhenRole>
				<EditStudentDrawer student={student}>
					<DropdownMenuActionItem>
						<PenIcon />
						Edit Student
					</DropdownMenuActionItem>
				</EditStudentDrawer>
				<RenderWhenRole role={["admin", "scheduler"]}>
					<UserEditDrawer userId={student.id}>
						<DropdownMenuActionItem>
							<PenIcon />
							Edit User
						</DropdownMenuActionItem>
					</UserEditDrawer>
				</RenderWhenRole>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

const columnHelper = createColumnHelper<DataTableFeatures, StudentRecord>();

export const columns: ColumnDef<DataTableFeatures, StudentRecord>[] =
	columnHelper.columns([
		columnHelper.accessor((row) => row.user?.name, {
			id: "name",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Student" />
			),
			enableColumnFilter: true,
			enableSorting: true,
			meta: {
				label: "Student",
				placeholder: "Search students...",
				variant: "text",
			},
			cell: ({ row }) => (
				<FetchUser id={row.original.id} isPending={<UserCellSkeleton />}>
					{(user) => (
						<Button variant="link" asChild className="h-auto p-0">
							<Link href={`/students/${row.original.id}` as "/"}>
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
										{user.phoneNumber && (
											<ItemDescription>{user.phoneNumber}</ItemDescription>
										)}
									</ItemContent>
								</Item>
							</Link>
						</Button>
					)}
				</FetchUser>
			),
		}),
		columnHelper.accessor("id", {
			id: "id",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Student ID" />
			),
			enableSorting: true,
			cell: ({ getValue }) => {
				const id = getValue();
				if (!id) return null;
				return (
					<Button variant="link" asChild>
						<Link href={`/students/${id}` as "/"}>{id}</Link>
					</Button>
				);
			},
		}),
		columnHelper.accessor("program", {
			id: "program",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Program" />
			),
			enableColumnFilter: true,
			enableSorting: true,
			meta: {
				label: "Program",
				placeholder: "Search program...",
				variant: "text",
			},
			cell: ({ getValue }) => <ProgramLink id={getValue()} />,
		}),
		columnHelper.display({
			id: "courses",
			header: "Courses",
			cell: ({ row }) => {
				const courses = row.original.courses;
				if (!courses?.length) return null;
				return (
					<div className="flex flex-wrap gap-1">
						{courses.map((course) => (
							<Tooltip key={course.courseId}>
								<TooltipTrigger asChild>
									<Badge variant="secondary">
										{course.courseInfo?.name ?? "Unknown course"}
									</Badge>
								</TooltipTrigger>
								<TooltipContent>
									{course.courseInfo
										? formatLocaleLabel(course.courseInfo.language)
										: "Language unknown"}
								</TooltipContent>
							</Tooltip>
						))}
					</div>
				);
			},
		}),
		columnHelper.accessor("startAt", {
			id: "startAt",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="First Lesson" />
			),
			enableSorting: true,
			cell: ({ getValue }) => {
				const value = getValue();
				return value ? formatDateTime(value) : null;
			},
		}),
		columnHelper.accessor("schooling", {
			id: "schooling",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Schooling" />
			),
			enableColumnFilter: true,
			enableSorting: true,
			meta: {
				label: "Schooling",
				placeholder: "Search schooling...",
				variant: "text",
			},
			cell: ({ getValue }) => getValue() ?? null,
		}),
		columnHelper.accessor("age", {
			id: "age",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Age" />
			),
			enableColumnFilter: true,
			enableSorting: true,
			meta: { label: "Age", variant: "number" },
			cell: ({ getValue }) => getValue() ?? null,
		}),
		columnHelper.accessor("grade", {
			id: "grade",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Grade" />
			),
			enableColumnFilter: true,
			enableSorting: true,
			meta: { label: "Grade", variant: "number" },
			cell: ({ getValue }) => getValue() ?? null,
		}),
		columnHelper.accessor("country", {
			id: "country",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Country" />
			),
			enableSorting: true,
			cell: ({ getValue }) => {
				const country = getValue();
				return country ? getCountryName(country) : null;
			},
		}),
		columnHelper.accessor("currency", {
			id: "currency",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Currency" />
			),
			enableSorting: true,
			cell: ({ getValue }) => getValue(),
		}),
		columnHelper.display({
			id: "languages",
			header: "Languages",
			cell: ({ row }) => {
				const langs = row.original.languages;
				if (!langs?.length) return null;
				return langs?.map((code) => formatLocaleLabel(code)).join(", ");
			},
		}),
		columnHelper.display({
			id: "attendedLessons",
			header: () => (
				<Tooltip>
					<TooltipTrigger className="cursor-help">Attended</TooltipTrigger>
					<TooltipContent>Lessons marked as attended</TooltipContent>
				</Tooltip>
			),
			cell: ({ row }) => row.original.attendedLessons?.length ?? 0,
		}),
		columnHelper.display({
			id: "supervisor",
			header: () => (
				<Tooltip>
					<TooltipTrigger className="cursor-help">Supervisor</TooltipTrigger>
					<TooltipContent>Assigned scheduler supervisor</TooltipContent>
				</Tooltip>
			),
			cell: ({ row }) => {
				const supervisorId = row.original.supervisorId;
				if (!supervisorId) {
					return <Badge variant="outline">Not Assigned</Badge>;
				}
				return (
					<HoverCard>
						<HoverCardTrigger asChild>
							<Button variant="link" asChild>
								<Link href={`/schedulers/${supervisorId}` as "/"}>
									<FetchUser
										id={supervisorId}
										isPending={<UserInlineSkeleton />}
									>
										{(supervisor) => supervisor.name}
									</FetchUser>
								</Link>
							</Button>
						</HoverCardTrigger>
						<HoverCardContent className="w-64">
							<FetchUser id={supervisorId} isPending={<UserCellSkeleton />}>
								{(supervisor) => (
									<Item>
										<ItemMedia>
											<Avatar size="sm">
												<AvatarImage
													src={supervisor.image ?? undefined}
													alt={supervisor.name}
												/>
												<AvatarFallback>
													{supervisor.name?.[0] ?? "S"}
												</AvatarFallback>
											</Avatar>
										</ItemMedia>
										<ItemContent>
											<ItemTitle>{supervisor.name}</ItemTitle>
											<ItemDescription>{supervisor.email}</ItemDescription>
											{supervisor.phoneNumber && (
												<ItemDescription>
													{supervisor.phoneNumber}
												</ItemDescription>
											)}
										</ItemContent>
									</Item>
								)}
							</FetchUser>
						</HoverCardContent>
					</HoverCard>
				);
			},
		}),
		columnHelper.display({
			id: "mentor",
			header: () => (
				<Tooltip>
					<TooltipTrigger className="cursor-help">Mentor</TooltipTrigger>
					<TooltipContent>Assigned teacher mentor</TooltipContent>
				</Tooltip>
			),
			cell: ({ row }) => {
				const mentorId = row.original.mentorId;
				if (!mentorId) {
					return <Badge variant="outline">Not Assigned</Badge>;
				}
				return (
					<HoverCard>
						<HoverCardTrigger asChild>
							<Button variant="link" asChild>
								<Link href={`/teachers/${mentorId}` as "/"}>
									<FetchUser id={mentorId} isPending={<UserInlineSkeleton />}>
										{(mentor) => mentor.name}
									</FetchUser>
								</Link>
							</Button>
						</HoverCardTrigger>
						<HoverCardContent className="w-64">
							<FetchUser id={mentorId} isPending={<UserCellSkeleton />}>
								{(mentor) => (
									<Item>
										<ItemMedia>
											<Avatar size="sm">
												<AvatarImage
													src={mentor.image ?? undefined}
													alt={mentor.name}
												/>
												<AvatarFallback>
													{mentor.name?.[0] ?? "M"}
												</AvatarFallback>
											</Avatar>
										</ItemMedia>
										<ItemContent>
											<ItemTitle>{mentor.name}</ItemTitle>
											<ItemDescription>{mentor.email}</ItemDescription>
											{mentor.phoneNumber && (
												<ItemDescription>{mentor.phoneNumber}</ItemDescription>
											)}
										</ItemContent>
									</Item>
								)}
							</FetchUser>
						</HoverCardContent>
					</HoverCard>
				);
			},
		}),
		columnHelper.accessor("paid", {
			id: "paid",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Payment" />
			),
			enableSorting: true,
			cell: ({ getValue }) => {
				const variant = getValue() ? "secondary" : "outline";
				const text = getValue() ? "Paid" : "Pending";
				return <Badge variant={variant}>{text}</Badge>;
			},
		}),
		columnHelper.accessor("amount", {
			id: "amount",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Amount" />
			),
			enableColumnFilter: true,
			enableSorting: true,
			meta: { label: "Amount", variant: "number" },
			cell: ({ getValue }) => getValue(),
		}),
		columnHelper.accessor("remaining", {
			id: "remaining",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Remaining" />
			),
			enableColumnFilter: true,
			enableSorting: true,
			meta: { label: "Remaining", variant: "number" },
			cell: ({ getValue }) => getValue(),
		}),
		columnHelper.accessor("onboarded", {
			id: "onboarded",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Onboarded" />
			),
			enableSorting: true,
			cell: ({ getValue }) => {
				const variant = getValue() ? "secondary" : "outline";
				const text = getValue() ? "Yes" : "No";
				return <Badge variant={variant}>{text}</Badge>;
			},
		}),
		columnHelper.accessor("points", {
			id: "points",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Points" />
			),
			enableColumnFilter: true,
			enableSorting: true,
			meta: { label: "Points", variant: "number" },
			cell: ({ getValue }) => getValue(),
		}),
		columnHelper.accessor("streak", {
			id: "streak",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Streak" />
			),
			enableColumnFilter: true,
			enableSorting: true,
			meta: { label: "Streak", variant: "number" },
			cell: ({ getValue }) => getValue(),
		}),
		columnHelper.accessor("lastActivity", {
			id: "lastActivity",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Last Activity" />
			),
			enableSorting: true,
			cell: ({ getValue }) => {
				const value = getValue();
				return value ? `${getRelateTime(value)} ago` : null;
			},
		}),
		columnHelper.display({
			id: "address",
			header: "Address",
			cell: ({ row }) => {
				const address = row.original.address;
				return address ? `${address.city}, ${address.state}` : null;
			},
		}),
		columnHelper.display({
			id: "currentAddress",
			header: "Current Address",
			cell: ({ row }) => {
				const address = row.original.currentAddress;
				return address ? `${address.city}, ${address.state}` : null;
			},
		}),
		columnHelper.display({
			id: "notes",
			header: "Notes",
			cell: ({ row }) => row.original.notes.length,
		}),
		columnHelper.accessor("updatedAt", {
			id: "updatedAt",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Updated" />
			),
			enableSorting: true,
			cell: ({ getValue }) => {
				const value = getValue();
				return value ? `${getRelateTime(value)} ago` : null;
			},
		}),
		columnHelper.accessor("createdAt", {
			id: "createdAt",
			header: ({ column }) => (
				<DataTableColumnHeader column={column} label="Joined" />
			),
			enableSorting: true,
			cell: ({ getValue }) => `${getRelateTime(new Date(getValue()))} ago`,
		}),
		columnHelper.display({
			id: "actions",
			header: "Actions",
			enableSorting: false,
			enableHiding: false,
			cell: ({ row }) => <StudentActions student={row.original} />,
		}),
	]);

export const columnVisibility = {
	id: false,
	schooling: false,
	grade: false,
	languages: false,
	amount: false,
	onboarded: false,
	points: false,
	streak: false,
	lastActivity: false,
	address: false,
	currentAddress: false,
	notes: false,
	updatedAt: false,
};

export default function Page() {
	const { data = [], isPending } = useQuery(
		api.core.student.list.queryOptions(),
	);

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
				<FrameTitle>Students</FrameTitle>
				<FrameDescription>
					Manage student profiles and enrollment
				</FrameDescription>
				<FrameActions>
					<ButtonGroup>
						{isPending && (
							<Button variant="outline" size="icon" disabled>
								<Spinner />
							</Button>
						)}
						<Button asChild>
							<Link href="/students/new">
								<PlusIcon />
								Add Student
							</Link>
						</Button>
					</ButtonGroup>
				</FrameActions>
			</FrameHeader>
			<FramePanel>
				<JoinedChart students={data} />
			</FramePanel>
			<FramePanel>
				<DataTable table={table}>
					<DataTableToolbar table={table} />
				</DataTable>
			</FramePanel>
		</Frame>
	);
}
