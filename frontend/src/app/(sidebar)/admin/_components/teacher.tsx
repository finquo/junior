"use client";

import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import {
	ArrowUpRightIcon,
	CalendarClockIcon,
	CalendarX2Icon,
	PenIcon,
	VideoIcon,
} from "lucide-react";
import Link from "next/link";
import { parseAsString, useQueryState } from "nuqs";
import { AvailabilityView } from "@/app/(sidebar)/(common)/teachers/_components/availability-view";
import {
	Frame,
	FrameDescription,
	FrameHeader,
	FramePanel,
	FrameTitle,
} from "@/components/reui/frame";
import { getSlotStatusBadgeVariant } from "@/components/slot-details";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyTitle } from "@/components/ui/empty";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { snakeToTitleCase } from "@/lib/utils";
import { StudentActivityTable } from "./students";

type ScheduleRecord = API_Returns["dashboard"]["upcoming"][number];

function ScheduleItem({
	slot,
	canJoin,
}: {
	slot: ScheduleRecord;
	canJoin: boolean;
}) {
	return (
		<Item variant="outline" size="sm">
			<ItemMedia variant="icon">
				<CalendarClockIcon />
			</ItemMedia>
			<ItemContent>
				<ItemTitle>
					{slot.lesson?.name ?? "Session"}
					{slot.student?.user?.name && ` · ${slot.student.user.name}`}
				</ItemTitle>
				<ItemDescription>
					{format(new Date(slot.startTime), "EEE, MMM d · p")} –{" "}
					{format(new Date(slot.expectedEndTime), "p")}
				</ItemDescription>
			</ItemContent>
			<ItemActions>
				{slot.rating && <Badge variant="secondary">★ {slot.rating}</Badge>}
				<Badge variant={getSlotStatusBadgeVariant(slot.status)}>
					{snakeToTitleCase(slot.status)}
				</Badge>
				<ButtonGroup>
					{canJoin && (
						<Button asChild size="sm">
							<a href={`/call/${slot.id}`} target="_blank" rel="noreferrer">
								<VideoIcon />
								Join
							</a>
						</Button>
					)}
					<Button asChild variant="outline" size="sm">
						<Link href={`/slots/${slot.id}` as "/"}>
							Details
							<ArrowUpRightIcon />
						</Link>
					</Button>
				</ButtonGroup>
			</ItemActions>
		</Item>
	);
}

function UpcomingSchedule() {
	const { data = [], isPending } = useQuery(
		api.dashboard.upcoming.queryOptions({ input: { limit: 20 } }),
	);

	return (
		<Card>
			<CardHeader>
				<CardTitle>Upcoming sessions</CardTitle>
				<CardDescription>Your next scheduled sessions</CardDescription>
			</CardHeader>
			<CardContent>
				{isPending && <Skeleton className="h-40 w-full" />}
				{!isPending && data.length === 0 && (
					<Empty>
						<EmptyTitle>No upcoming sessions</EmptyTitle>
						<EmptyDescription>Nothing is scheduled for you.</EmptyDescription>
					</Empty>
				)}
				<ItemGroup>
					{data.map((slot) => (
						<ScheduleItem key={slot.id} slot={slot} canJoin />
					))}
				</ItemGroup>
			</CardContent>
		</Card>
	);
}

function PastSchedule() {
	const { data = [], isPending } = useQuery(
		api.dashboard.past.queryOptions({ input: { limit: 20 } }),
	);

	return (
		<Card>
			<CardHeader>
				<CardTitle>Past sessions</CardTitle>
				<CardDescription>Your 20 most recent sessions</CardDescription>
			</CardHeader>
			<CardContent>
				{isPending && <Skeleton className="h-40 w-full" />}
				{!isPending && data.length === 0 && (
					<Empty>
						<EmptyTitle>No past sessions</EmptyTitle>
						<EmptyDescription>
							Finished sessions will appear here.
						</EmptyDescription>
					</Empty>
				)}
				<ItemGroup>
					{data.map((slot) => (
						<ScheduleItem key={slot.id} slot={slot} canJoin={false} />
					))}
				</ItemGroup>
			</CardContent>
		</Card>
	);
}

function MyAvailability() {
	const { data, isPending } = useQuery(api.core.self.teacher.queryOptions());

	return (
		<Card>
			<CardHeader>
				<CardTitle>My availability</CardTitle>
				<CardDescription>
					The weekly hours students can book you
				</CardDescription>
				<CardAction>
					<ButtonGroup>
						<Button asChild variant="outline" size="sm">
							<Link href="/teacher/availability">
								<PenIcon />
								Edit availability
							</Link>
						</Button>
						<Button asChild variant="outline" size="sm">
							<Link href="/teacher/leave">
								<CalendarX2Icon />
								Leave
							</Link>
						</Button>
					</ButtonGroup>
				</CardAction>
			</CardHeader>
			<CardContent>
				{isPending && <Skeleton className="h-40 w-full" />}
				{data && <AvailabilityView availability={data.availability} />}
			</CardContent>
		</Card>
	);
}

export function TeacherDashboard() {
	const [tab, setTab] = useQueryState(
		"tab",
		parseAsString.withDefault("sessions"),
	);

	return (
		<Frame>
			<FrameHeader>
				<FrameTitle>Dashboard</FrameTitle>
				<FrameDescription>
					Your schedule and the students you mentor
				</FrameDescription>
			</FrameHeader>

			<FramePanel>
				<Tabs value={tab} onValueChange={setTab}>
					<TabsList>
						<TabsTrigger value="sessions">Sessions</TabsTrigger>
						<TabsTrigger value="students">My students</TabsTrigger>
						<TabsTrigger value="availability">Availability</TabsTrigger>
					</TabsList>
					<TabsContent value="sessions" className="flex flex-col gap-4">
						<UpcomingSchedule />
						<PastSchedule />
					</TabsContent>
					<TabsContent value="students">
						<StudentActivityTable compact />
					</TabsContent>
					<TabsContent value="availability">
						<MyAvailability />
					</TabsContent>
				</Tabs>
			</FramePanel>
		</Frame>
	);
}
