"use client";

import { useMutation } from "@tanstack/react-query";
import { format, formatDistanceToNow } from "date-fns";
import { Badge } from "design/ui/badge";
import { Button } from "design/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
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
import { ScrollArea } from "design/ui/scroll-area";
import { Skeleton } from "design/ui/skeleton";
import { toast } from "design/ui/toast";
import { langFlag, langName } from "language-emoji";
import {
	BookOpenIcon,
	CalendarClockIcon,
	CalendarDaysIcon,
	CircleCheckBigIcon,
	ClockIcon,
	MessageSquarePlusIcon,
	StarIcon,
	UserRoundIcon,
	VideoIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { api, refetchAPIs } from "@/hooks/api";
import { FetchLesson } from "@/hooks/lesson";
import { FetchUser } from "@/hooks/user";
import type { API_Returns } from "@/lib/api";
import { cn } from "@/lib/utils";
import { FeedbackDialog } from "../../../_components/feedback-dialog";
import { slotLabel, slotVariant } from "../../../_components/slot-status";
import { QuizResultsDialog } from "./quiz-results-dialog";

type SlotRecord = API_Returns["student"]["getSlots"][number];
type LessonData = NonNullable<API_Returns["common"]["getLesson"]>;

function slotTime(slot: SlotRecord) {
	return `${format(new Date(slot.startTime), "EEE, MMM d · p")} - ${format(new Date(slot.expectedEndTime), "p")}`;
}

function LessonDetailsDialog({ lessonId }: { lessonId: string }) {
	return (
		<Dialog>
			<DialogTrigger
				render={<Badge variant="main" className="cursor-pointer" />}
			>
				Lesson
			</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Lesson details</DialogTitle>
					<DialogDescription>
						What this class lesson is about.
					</DialogDescription>
				</DialogHeader>
				<FetchLesson
					id={lessonId}
					isPending={<Skeleton className="h-24 w-full" />}
					notFound={
						<ItemDescription>Lesson details not found.</ItemDescription>
					}
				>
					{(lesson: LessonData) => (
						<ItemGroup>
							<Item>
								<ItemMedia variant="icon">
									<BookOpenIcon />
								</ItemMedia>
								<ItemContent>
									<ItemTitle>{lesson.name}</ItemTitle>
									{lesson.description ? (
										<ItemDescription>{lesson.description}</ItemDescription>
									) : null}
								</ItemContent>
							</Item>
							<Item>
								<ItemMedia variant="icon">
									<CalendarDaysIcon />
								</ItemMedia>
								<ItemContent>
									<ItemTitle>Language</ItemTitle>
									<ItemDescription>
										{langFlag(lesson.language) ?? ""}{" "}
										{langName(lesson.language) ?? lesson.language}
									</ItemDescription>
								</ItemContent>
							</Item>
						</ItemGroup>
					)}
				</FetchLesson>
				<DialogFooter>
					<DialogClose render={<Button variant="neutral" />}>Close</DialogClose>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

export function RescheduleDialog({ slotId }: { slotId: string }) {
	const { mutate, isPending } = useMutation(
		api.student.requestReschedule.mutationOptions({
			onSuccess: async () => {
				await refetchAPIs([api.student.getSlots.queryKey()]);
				toast.add({
					title: "Reschedule requested",
					description: "Your teacher will be notified.",
					type: "success",
				});
			},
			onError: () => {
				toast.add({
					title: "Couldn't request reschedule",
					description: "Please try again in a moment.",
					type: "error",
				});
			},
		}),
	);

	return (
		<Dialog>
			<DialogTrigger render={<Button size="sm" variant="amber" />}>
				Request reschedule
			</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Request reschedule?</DialogTitle>
					<DialogDescription>
						Your teacher will be notified that you need a new time for this
						class.
					</DialogDescription>
				</DialogHeader>
				<DialogFooter className="justify-end gap-2">
					<DialogClose render={<Button variant="neutral" />}>
						Cancel
					</DialogClose>
					<DialogClose
						render={
							<Button
								variant="amber"
								disabled={isPending}
								onClick={() => mutate({ id: slotId })}
							/>
						}
					>
						{isPending ? "Requesting..." : "Yes, request reschedule"}
					</DialogClose>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

function SlotDetailsDialog({ slot }: { slot: SlotRecord }) {
	const startsIn = formatDistanceToNow(new Date(slot.startTime), {
		addSuffix: true,
	});
	const canReschedule = slot.status !== "request_reschedule";

	return (
		<Dialog>
			<DialogTrigger render={<Button size="sm" />}>Details</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Class details</DialogTitle>
					<DialogDescription>Starts {startsIn}.</DialogDescription>
				</DialogHeader>
				<ItemGroup>
					<Item variant={"neutral"}>
						<ItemMedia variant="image">
							<BookOpenIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>Lesson</ItemTitle>
							<FetchLesson
								id={slot.lessonId}
								isPending={<Skeleton className="h-4 w-32" />}
								notFound={<ItemDescription>Lesson</ItemDescription>}
							>
								{(lesson: LessonData) => (
									<ItemDescription>{lesson.name}</ItemDescription>
								)}
							</FetchLesson>
						</ItemContent>
					</Item>
					<Item variant={"neutral"}>
						<ItemMedia variant="image">
							<CalendarClockIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>Time</ItemTitle>
							<ItemDescription>{slotTime(slot)}</ItemDescription>
						</ItemContent>
					</Item>
					<Item variant={"neutral"}>
						<ItemMedia variant="image">
							<UserRoundIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>Teacher</ItemTitle>
							<FetchUser
								id={slot.teacherId}
								isPending={<Skeleton className="h-4 w-32" />}
								notFound={<ItemDescription>Not picked yet</ItemDescription>}
							>
								{(teacher) => <ItemDescription>{teacher.name}</ItemDescription>}
							</FetchUser>
						</ItemContent>
					</Item>
					<Item variant={"neutral"}>
						<ItemMedia variant="image">
							<ClockIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>Status</ItemTitle>
							<ItemDescription>{slotLabel[slot.status]}</ItemDescription>
						</ItemContent>
					</Item>
				</ItemGroup>
				<DialogFooter className="justify-between gap-2">
					<DialogClose render={<Button variant="neutral" />}>Close</DialogClose>
					{canReschedule ? <RescheduleDialog slotId={slot.id} /> : null}
					<Button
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
						Join class
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

function RateSlotDialog({ slotId }: { slotId: string }) {
	const [open, setOpen] = useState(false);
	const [selected, setSelected] = useState(0);
	const [hovered, setHovered] = useState(0);

	const { mutate, isPending } = useMutation(
		api.student.rateSlot.mutationOptions({
			onSuccess: async () => {
				await refetchAPIs([
					api.student.getSlots.queryKey(),
					api.student.getSlot.queryKey({ input: { id: slotId } }),
				]);
				toast.add({
					title: "Thanks for rating your class",
					type: "success",
				});
				setOpen(false);
			},
			onError: (error) => {
				toast.add({
					title: error.message || "Couldn't submit rating",
					type: "error",
				});
			},
		}),
	);

	const activeStars = hovered || selected;

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger render={<Button size="sm" variant="default" />}>
				<StarIcon />
				Rate class
			</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Rate this class</DialogTitle>
					<DialogDescription>
						Select 1 to 5 stars. You can also share optional written feedback.
					</DialogDescription>
				</DialogHeader>
				<div
					role="radiogroup"
					aria-label="Class rating"
					className="flex items-center justify-center gap-2 py-2"
					onMouseLeave={() => setHovered(0)}
				>
					{[1, 2, 3, 4, 5].map((star) => {
						const filled = star <= activeStars;
						return (
							<button
								key={star}
								type="button"
								disabled={isPending}
								aria-label={`Rate ${star} out of 5 stars`}
								onMouseEnter={() => setHovered(star)}
								onClick={() => setSelected(star)}
								className="cursor-pointer rounded p-1 transition-transform hover:scale-110"
							>
								<StarIcon
									className={cn(
										"size-7 transition-colors",
										filled
											? "fill-amber-400 text-amber-400"
											: "text-foreground/40",
									)}
								/>
							</button>
						);
					})}
				</div>
				<DialogFooter className="gap-2">
					<FeedbackDialog type="join" reference={`slot:${slotId}`}>
						<Button size="sm" variant="neutral" className="me-auto">
							<MessageSquarePlusIcon />
							Written feedback
						</Button>
					</FeedbackDialog>
					<DialogClose render={<Button size="sm" variant="neutral" />}>
						Cancel
					</DialogClose>
					<Button
						size="sm"
						disabled={selected === 0 || isPending}
						onClick={() => mutate({ id: slotId, rating: selected })}
					>
						{isPending ? "Submitting..." : "Submit"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

export function PastSlotItem({ slot }: { slot: SlotRecord }) {
	const canReschedule = slot.status !== "request_reschedule";
	const canRate = slot.status === "attended" && slot.rating == null;

	return (
		<Item orientation="horizontal">
			<ItemContent>
				<FetchLesson
					id={slot.lessonId}
					isPending={<Skeleton className="h-4 w-32" />}
					notFound={<ItemTitle>Lesson</ItemTitle>}
				>
					{(lesson: LessonData) => <ItemTitle>{lesson.name}</ItemTitle>}
				</FetchLesson>
				<ItemDescription>{slotTime(slot)}</ItemDescription>
				<div className="flex flex-wrap gap-1">
					{slot.lessonId ? (
						<LessonDetailsDialog lessonId={slot.lessonId} />
					) : null}
					<Badge variant={"neutral"}>{slotLabel[slot.status]}</Badge>
					{slot.rating != null && (
						<Badge variant={"amber"}>
							<StarIcon className="size-3 fill-current" />
							{slot.rating}/5
						</Badge>
					)}
				</div>
			</ItemContent>
			<ItemMedia variant="icon">
				<CircleCheckBigIcon />
			</ItemMedia>
			<ItemActions className="*:flex-1" style={{ flexBasis: "100%" }}>
				{canRate && <RateSlotDialog slotId={slot.id} />}
				{canReschedule && <RescheduleDialog slotId={slot.id} />}
				<QuizResultsDialog slot={slot} />
			</ItemActions>
		</Item>
	);
}

function CurrentSlotItem({ slot }: { slot: SlotRecord }) {
	const canReschedule = slot.status !== "request_reschedule";

	return (
		<Item orientation="horizontal">
			<ItemContent>
				<FetchLesson
					id={slot.lessonId}
					isPending={<Skeleton className="h-4 w-32" />}
					notFound={<ItemTitle>Lesson</ItemTitle>}
				>
					{(lesson: LessonData) => <ItemTitle>{lesson.name}</ItemTitle>}
				</FetchLesson>
				<ItemDescription>{slotTime(slot)}</ItemDescription>
				<div className="flex gap-1">
					{slot.lessonId && <LessonDetailsDialog lessonId={slot.lessonId} />}
					<Badge variant={"neutral"}>{slotLabel[slot.status]}</Badge>
				</div>
			</ItemContent>
			<ItemMedia variant="icon">
				<CalendarClockIcon />
			</ItemMedia>
			<ItemActions className="*:flex-1" style={{ flexBasis: "100%" }}>
				{canReschedule && <RescheduleDialog slotId={slot.id} />}
				<SlotDetailsDialog slot={slot} />
			</ItemActions>
		</Item>
	);
}

function SectionEmpty({
	icon,
	title,
	description,
}: {
	icon: React.ReactNode;
	title: string;
	description: string;
}) {
	return (
		<Empty>
			<EmptyHeader>
				<EmptyMedia variant="icon">{icon}</EmptyMedia>
				<EmptyTitle>{title}</EmptyTitle>
				<EmptyDescription>{description}</EmptyDescription>
			</EmptyHeader>
		</Empty>
	);
}

function PastClassesDialog({
	slots,
	children,
}: {
	slots: SlotRecord[];
	children: React.ReactElement;
}) {
	return (
		<Dialog>
			<DialogTrigger render={children}>See all past classes</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>All past classes</DialogTitle>
					<DialogDescription>Every class you already had.</DialogDescription>
				</DialogHeader>
				<ScrollArea className="h-96 pr-3">
					<ItemGroup>
						{slots.map((slot) => (
							<PastSlotItem key={slot.id} slot={slot} />
						))}
					</ItemGroup>
				</ScrollArea>
				<DialogFooter>
					<DialogClose render={<Button variant="neutral" />}>Close</DialogClose>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

function isPastSlot(slot: SlotRecord, now: number) {
	if (slot.status === "attended") return true;
	if (slot.status === "request_reschedule") {
		const endedAt = new Date(slot.endTime ?? slot.expectedEndTime).getTime();
		return endedAt <= now;
	}
	return false;
}

export function ProgramSchedule({ slots }: { slots: SlotRecord[] }) {
	const now = Date.now();
	const pastSlots = slots
		.filter((slot) => isPastSlot(slot, now))
		.sort(
			(a, b) =>
				new Date(b.startTime).getTime() - new Date(a.startTime).getTime(),
		);
	const currentSlots = slots
		.filter((slot) => !isPastSlot(slot, now))
		.sort(
			(a, b) =>
				new Date(a.startTime).getTime() - new Date(b.startTime).getTime(),
		);
	const visiblePastSlots = pastSlots.slice(0, 3);
	const remainingPastCount = pastSlots.length - visiblePastSlots.length;

	return (
		<div className="flex flex-col items-start gap-4 *:flex-1 lg:flex-row">
			<Card>
				<CardHeader>
					<CardTitle>Past classes</CardTitle>
					<CardDescription>
						Classes you already had and the lessons you covered.
					</CardDescription>
				</CardHeader>
				<CardContent>
					{pastSlots.length === 0 ? (
						<SectionEmpty
							icon={<CalendarDaysIcon />}
							title="No past classes yet"
							description="Your finished classes will show up here."
						/>
					) : (
						<ItemGroup>
							{visiblePastSlots.map((slot) => (
								<PastSlotItem key={slot.id} slot={slot} />
							))}
						</ItemGroup>
					)}
				</CardContent>
				<CardFooter className="justify-between gap-2">
					{remainingPastCount > 0 && (
						<PastClassesDialog slots={pastSlots}>
							<Button size="sm" className={"flex-1"} />
						</PastClassesDialog>
					)}
					<FeedbackDialog type="dashboard">
						<Button className={"flex-1"} size="sm" variant="neutral">
							<MessageSquarePlusIcon />
							Feedback
						</Button>
					</FeedbackDialog>
				</CardFooter>
			</Card>

			{currentSlots.length > 0 && (
				<Card>
					<CardHeader>
						<CardTitle>Current schedule</CardTitle>
						<CardDescription>
							Your upcoming classes. Open one to see the details.
						</CardDescription>
					</CardHeader>
					<CardContent>
						<ItemGroup>
							{currentSlots.map((slot) => (
								<CurrentSlotItem key={slot.id} slot={slot} />
							))}
						</ItemGroup>
					</CardContent>
				</Card>
			)}
		</div>
	);
}
