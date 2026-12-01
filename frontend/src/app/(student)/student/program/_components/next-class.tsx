"use client";

import { format, formatDistanceToNow } from "date-fns";
import { CalendarClockIcon, UserRoundIcon, VideoIcon } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import {
	Item,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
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
					<Item variant="outline">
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
					<Item variant="outline">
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
				<Button asChild>
					<Link
						href={`/call/${slot.id}` as "/"}
						target="_blank"
						rel="noopener noreferrer"
					>
						<VideoIcon />
						Join Class
					</Link>
				</Button>
			</CardFooter>
		</Card>
	);
}
