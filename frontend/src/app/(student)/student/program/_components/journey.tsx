"use client";

import { format } from "date-fns";
import { langFlag, langName } from "language-emoji";
import {
	BookOpenIcon,
	CalendarClockIcon,
	CircleCheckBigIcon,
	PackageIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import { Progress } from "@/components/ui/progress";
import type { API_Returns } from "@/lib/api";
import { slotLabel, slotVariant } from "./slot-status";

type ProgramData = NonNullable<API_Returns["student"]["getProgram"]>;
type LessonRecord = API_Returns["student"]["getLessons"][number];
type SlotRecord = API_Returns["student"]["getSlots"][number];

function MaterialsDialog({ program }: { program: ProgramData }) {
	return (
		<Dialog>
			<DialogTrigger asChild>
				<Button variant="outline">
					<PackageIcon />
					Materials
				</Button>
			</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Your Materials</DialogTitle>
					<DialogDescription>
						Worksheets and other things you'll use in your classes.
					</DialogDescription>
				</DialogHeader>
				<ItemGroup>
					{program.materials.map((material) => {
						const lessonWord =
							material.lessons.length === 1 ? "lesson" : "lessons";

						return (
							<Item key={material.id} variant="muted">
								<ItemMedia variant="icon">
									<PackageIcon />
								</ItemMedia>
								<ItemContent>
									<ItemTitle>{material.name}</ItemTitle>
								</ItemContent>
								<ItemActions>
									<Badge>
										{material.lessons.length} {lessonWord}
									</Badge>
								</ItemActions>
							</Item>
						);
					})}
				</ItemGroup>
			</DialogContent>
		</Dialog>
	);
}

function LessonStep({
	lesson,
	slot,
}: {
	lesson: LessonRecord;
	slot: SlotRecord | undefined;
}) {
	const bookedAt = slot
		? format(new Date(slot.startTime), "EEE, MMM d • p")
		: undefined;
	const details = [
		lesson.description,
		`${langFlag(lesson.language)} ${langName(lesson.language)}`,
		bookedAt,
	]
		.filter(Boolean)
		.join(" · ");

	let icon = <BookOpenIcon />;
	let badge = <Badge variant="outline">Not booked yet</Badge>;
	if (slot) {
		icon = <CalendarClockIcon />;
		badge = (
			<Badge variant={slotVariant[slot.status]}>{slotLabel[slot.status]}</Badge>
		);
	}
	if (lesson.attended) {
		icon = <CircleCheckBigIcon />;
		badge = <Badge variant="success">Done</Badge>;
	}

	return (
		<Item variant="outline">
			<ItemMedia variant="icon">{icon}</ItemMedia>
			<ItemContent>
				<ItemTitle>{`Lesson ${lesson.position}: ${lesson.name}`}</ItemTitle>
				{details ? <ItemDescription>{details}</ItemDescription> : null}
			</ItemContent>
			<ItemActions>{badge}</ItemActions>
		</Item>
	);
}

export function Journey({
	program,
	lessons,
	upcoming,
}: {
	program: ProgramData;
	lessons: LessonRecord[];
	upcoming: SlotRecord[];
}) {
	const doneCount = lessons.filter((lesson) => lesson.attended).length;
	const progressValue =
		lessons.length > 0 ? (doneCount / lessons.length) * 100 : 0;
	const description =
		program.description ?? "Every lesson you finish is one step forward!";

	return (
		<Card>
			<CardHeader>
				<CardTitle>{program.name}</CardTitle>
				<CardDescription>{description}</CardDescription>
				<CardAction>
					<MaterialsDialog program={program} />
				</CardAction>
			</CardHeader>
			<CardContent>
				<ItemGroup>
					<Item variant="muted">
						<ItemContent>
							<ItemTitle>Your journey</ItemTitle>
							<ItemDescription>
								You finished {doneCount} of {lessons.length} lessons
							</ItemDescription>
						</ItemContent>
						<ItemActions>
							<Progress value={progressValue} className="w-32" />
						</ItemActions>
					</Item>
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
					) : null}
					{lessons.map((lesson) => (
						<LessonStep
							key={lesson.id}
							lesson={lesson}
							slot={upcoming.find((slot) => slot.lessonId === lesson.id)}
						/>
					))}
				</ItemGroup>
			</CardContent>
		</Card>
	);
}
