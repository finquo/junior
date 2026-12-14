"use client";

import { Badge } from "design/ui/badge";
import { Button } from "design/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "design/ui/dialog";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "design/ui/empty";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "design/ui/item";
import { Progress } from "design/ui/progress";
import { ScrollArea } from "design/ui/scroll-area";
import { langFlag, langName } from "language-emoji";
import {
	BookOpenIcon,
	CalendarClockIcon,
	CircleCheckBigIcon,
	ListIcon,
} from "lucide-react";
import { useState } from "react";
import { LoadQuery } from "@/app/(student)/_components/load-query";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { Mentor } from "./mentor";
import { UpcomingLessonCard } from "./upcoming-lesson-card";

type ProgramData = NonNullable<API_Returns["student"]["getProgram"]>;
type LessonRecord = API_Returns["student"]["getLessons"][number];
type SlotRecord = API_Returns["student"]["getSlots"][number];

function LessonStep({ lesson }: { lesson: LessonRecord }) {
	const details = [
		lesson.description,
		`${langFlag(lesson.language)} ${langName(lesson.language)}`,
	]
		.filter(Boolean)
		.join(" · ");

	let icon = <BookOpenIcon />;
	let badge = <Badge variant="amber">Not scheduled yet</Badge>;
	if (lesson.attended) {
		icon = <CircleCheckBigIcon />;
		badge = <Badge variant="main">Done</Badge>;
	}

	return (
		<Item variant={"neutral"}>
			<ItemMedia variant="icon">{icon}</ItemMedia>
			<ItemContent>
				<ItemTitle>{`Lesson ${lesson.position}: ${lesson.name}`}</ItemTitle>
				{details ? <ItemDescription>{details}</ItemDescription> : null}
			</ItemContent>
			<ItemActions>{badge}</ItemActions>
		</Item>
	);
}

export function LessonsDialog({ lessons }: { lessons: LessonRecord[] }) {
	return (
		<Dialog>
			<DialogTrigger render={<Button size="sm" variant="neutral" />}>
				<ListIcon />
				See all lessons
			</DialogTrigger>
			<DialogContent className="max-w-2xl">
				<DialogHeader>
					<DialogTitle>All lessons</DialogTitle>
					<DialogDescription>
						Every lesson in your program, in order.
					</DialogDescription>
				</DialogHeader>
				<ScrollArea className="h-96 pr-3">
					{lessons.length === 0 ? (
						<Empty>
							<EmptyHeader>
								<EmptyMedia variant="icon">
									<BookOpenIcon />
								</EmptyMedia>
								<EmptyTitle>No lessons yet</EmptyTitle>
								<EmptyDescription>
									Your lessons will show up here soon.
								</EmptyDescription>
							</EmptyHeader>
						</Empty>
					) : (
						<ItemGroup>
							{lessons.map((lesson) => (
								<LessonStep key={lesson.id} lesson={lesson} />
							))}
						</ItemGroup>
					)}
				</ScrollArea>
				<DialogFooter>
					<DialogClose render={<Button variant="neutral" />}>Close</DialogClose>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

export function Journey({
	program,
	lessons,
	slots,
}: {
	program: ProgramData;
	lessons: LessonRecord[];
	slots: SlotRecord[];
}) {
	const [showSchedule, setShowSchedule] = useState(false);
	const doneCount = lessons.filter((lesson) => lesson.attended).length;
	const progressValue =
		lessons.length > 0 ? (doneCount / lessons.length) * 100 : 0;
	const nextLesson = lessons.find((lesson) => !lesson.attended);
	const description =
		program.description ?? "Every lesson you finish is one step forward!";

	return (
		<div className="space-y-4">
			<Card>
				<CardHeader>
					<CardTitle>{program.name}</CardTitle>
					<CardDescription>{description}</CardDescription>
				</CardHeader>
				<CardContent>
					<ItemGroup>
						<Item variant="main">
							<ItemContent>
								<ItemTitle>Your journey</ItemTitle>
								<ItemDescription>
									You finished {doneCount} of {lessons.length} lessons
								</ItemDescription>
							</ItemContent>
							<ItemActions>
								<LessonsDialog lessons={lessons} />
							</ItemActions>
							<Progress value={progressValue} className="w-full" />
						</Item>
						{nextLesson ? (
							<Item>
								<ItemMedia variant="icon">
									<BookOpenIcon />
								</ItemMedia>
								<ItemContent>
									<ItemTitle>{`Next up: Lesson ${nextLesson.position}`}</ItemTitle>
									<ItemDescription>{nextLesson.name}</ItemDescription>
								</ItemContent>
								<ItemActions>
									<Button
										size="sm"
										variant={showSchedule ? "neutral" : "default"}
										onClick={() => setShowSchedule((prev) => !prev)}
									>
										<CalendarClockIcon />
										Upcoming Lesson
									</Button>
								</ItemActions>
							</Item>
						) : null}
						<LoadQuery
							label="Student Profile"
							skeleton={{ className: "h-16 w-full" }}
							api={api.core.self.student.queryOptions()}
							empty={() => <Mentor mentorId={null} />}
							error={() => <></>}
						>
							{(student) => <Mentor mentorId={student.mentorId} />}
						</LoadQuery>
					</ItemGroup>
				</CardContent>
			</Card>

			{showSchedule && (
				<UpcomingLessonCard
					lessons={lessons}
					slots={slots}
					onClose={() => setShowSchedule(false)}
				/>
			)}
		</div>
	);
}
