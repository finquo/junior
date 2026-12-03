"use client";

import { format, formatDistanceToNow } from "date-fns";
import { Badge } from "design/ui/badge";
import { Button } from "design/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "design/ui/empty";
import {
	Item,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "design/ui/item";
import { Skeleton } from "design/ui/skeleton";
import { CalendarClockIcon, UserRoundIcon, VideoIcon } from "lucide-react";
import Link from "next/link";
import { FetchLesson } from "@/hooks/lesson";
import { FetchUser } from "@/hooks/user";
import type { API_Returns } from "@/lib/api";
import { slotLabel, slotVariant } from "./slot-status";

type SlotRecord = API_Returns["student"]["getSlots"][number];

export function NextClass({ slot }: { slot: SlotRecord | undefined }) {
	if (!slot) {
		return (
			<Card>
				<CardContent>
					<Empty>
						<EmptyHeader>
							<EmptyMedia variant="icon">
								<CalendarClockIcon />
							</EmptyMedia>
							<EmptyTitle>No class booked yet</EmptyTitle>
							<EmptyDescription>
								When your next class is booked, it will show up right here.
							</EmptyDescription>
						</EmptyHeader>
					</Empty>
				</CardContent>
			</Card>
		);
	}

	const startsIn = formatDistanceToNow(new Date(slot.startTime), {
		addSuffix: true,
	});

	return (
		<Card>
			<CardHeader>
				<CardTitle>Your Next Class</CardTitle>
				<CardDescription>Starts {startsIn}. See you there!</CardDescription>
				<CardAction>
					<Badge variant={slotVariant[slot.status]}>
						{slotLabel[slot.status]}
					</Badge>
				</CardAction>
			</CardHeader>
			<CardContent>
				<ItemGroup>
					<Item>
						<ItemMedia variant="icon">
							<CalendarClockIcon />
						</ItemMedia>
						<ItemContent>
							<FetchLesson
								id={slot.lessonId}
								isPending={<Skeleton className="h-4 w-32" />}
								notFound={<ItemTitle>Your class</ItemTitle>}
							>
								{(lesson) => <ItemTitle>{lesson.name}</ItemTitle>}
							</FetchLesson>
							<ItemDescription>
								{format(new Date(slot.startTime), "EEEE, MMMM d • p")} –{" "}
								{format(new Date(slot.expectedEndTime), "p")}
							</ItemDescription>
						</ItemContent>
					</Item>
					<Item>
						<ItemMedia variant="icon">
							<UserRoundIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>Your teacher</ItemTitle>
							<FetchUser
								id={slot.teacherId}
								isPending={<Skeleton className="h-4 w-32" />}
								notFound={<ItemDescription>Not picked yet</ItemDescription>}
							>
								{(teacher) => <ItemDescription>{teacher.name}</ItemDescription>}
							</FetchUser>
						</ItemContent>
					</Item>
				</ItemGroup>
			</CardContent>
			<CardFooter className="justify-end">
				<Button
					variant="teal"
					nativeButton={false}
					render={
						<Link
							href={`/call/${slot.id}` as "/"}
							target="_blank"
							rel="noopener noreferrer"
						/>
					}
				>
					<VideoIcon />
					Join Class
				</Button>
			</CardFooter>
		</Card>
	);
}
