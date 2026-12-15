"use client";

import { useMutation } from "@tanstack/react-query";
import { format } from "date-fns";
import { Badge } from "design/ui/badge";
import { Button } from "design/ui/button";
import { ButtonGroup } from "design/ui/button-group";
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
	ClockIcon,
	EllipsisVerticalIcon,
	MessageCircleIcon,
	MessageSquarePlusIcon,
	PhoneIcon,
	StarIcon,
	UserRoundIcon,
	VideoIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { getRelateTime, getWhatsappLink } from "utils";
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

export const JOIN_WINDOW_MS = 10 * 60 * 1000;

export function slotTime(slot: SlotRecord) {
	return `${format(new Date(slot.startTime), "EEE, MMM d · p")} - ${format(new Date(slot.expectedEndTime), "p")}`;
}

function LessonDetails({ lessonId }: { lessonId: string }) {
	return (
		<FetchLesson
			id={lessonId}
			isPending={<Skeleton className="h-24 w-full" />}
			notFound={<ItemDescription>Lesson details not found.</ItemDescription>}
		>
			{(lesson: LessonData) => (
				<Item variant={"main"}>
					<ItemMedia variant="icon">
						<BookOpenIcon />
					</ItemMedia>
					<ItemContent>
						<ItemTitle>{lesson.name}</ItemTitle>
						{lesson.description && (
							<ItemDescription>{lesson.description}</ItemDescription>
						)}

						<ItemDescription>
							{langFlag(lesson.language) ?? ""}{" "}
							{langName(lesson.language) ?? lesson.language}
						</ItemDescription>
					</ItemContent>
				</Item>
			)}
		</FetchLesson>
	);
}

export function SlotDetailsDialog({
	slot,
	showJoin = true,
	children,
}: {
	slot: SlotRecord;
	showJoin?: boolean;
	children: React.ReactElement;
}) {
	const start = new Date(slot.startTime);
	const relative =
		start.getTime() > Date.now()
			? `in ${getRelateTime(start, true)}`
			: `${getRelateTime(start)} ago`;
	const canReschedule = slot.status !== "request_reschedule";

	return (
		<Dialog>
			<DialogTrigger render={children} />
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Class details</DialogTitle>
				</DialogHeader>
				<ItemGroup>
					{slot.lessonId ? <LessonDetails lessonId={slot.lessonId} /> : null}
					<Item variant={"neutral"}>
						<ItemMedia variant="image">
							<CalendarClockIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>Time</ItemTitle>
							<ItemDescription>
								{`${slotTime(slot)} (${relative})`}
							</ItemDescription>
						</ItemContent>
					</Item>
					<Item variant={"neutral"}>
						<ItemMedia variant="image">
							<UserRoundIcon />
						</ItemMedia>
						<FetchUser
							id={slot.teacherId}
							isPending={
								<ItemContent>
									<ItemTitle>Teacher</ItemTitle>
									<Skeleton className="h-4 w-32" />
								</ItemContent>
							}
							notFound={
								<ItemContent>
									<ItemTitle>Teacher</ItemTitle>
									<ItemDescription>Not picked yet</ItemDescription>
								</ItemContent>
							}
						>
							{(teacher) => (
								<>
									<ItemContent>
										<ItemTitle>Teacher</ItemTitle>
										<ItemDescription>{teacher.name}</ItemDescription>
									</ItemContent>
									{teacher.phoneNumber ? (
										<ItemActions>
											<ButtonGroup>
												<Button
													variant="teal"
													size="icon-sm"
													aria-label={`Call ${teacher.name}`}
													nativeButton={false}
													render={<a href={`tel:${teacher.phoneNumber}`} />}
												>
													<PhoneIcon />
												</Button>
												<Button
													variant="teal"
													size="icon-sm"
													aria-label={`WhatsApp ${teacher.name}`}
													nativeButton={false}
													render={
														<a
															href={getWhatsappLink(teacher.phoneNumber)}
															target="_blank"
															rel="noopener noreferrer"
														/>
													}
												>
													<MessageCircleIcon />
												</Button>
											</ButtonGroup>
										</ItemActions>
									) : null}
								</>
							)}
						</FetchUser>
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
					{canReschedule ? (
						<RescheduleDialog slotId={slot.id}>
							<Button variant="amber">Request reschedule</Button>
						</RescheduleDialog>
					) : null}
					{showJoin ? (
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
					) : null}
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

export function RescheduleDialog({
	slotId,
	children,
}: {
	slotId: string;
	children: React.ReactElement;
}) {
	const { mutate, isPending } = useMutation(
		api.student.requestReschedule.mutationOptions({
			onSuccess: async () => {
				await refetchAPIs([
					api.student.getSlots.queryKey(),
					api.student.getProgramSchedule.queryKey(),
				]);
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
			<DialogTrigger render={children} />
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

export function RateSlotDialog({
	slotId,
	initialRating,
	children,
}: {
	slotId: string;
	initialRating?: number | null;
	children: React.ReactElement;
}) {
	const [open, setOpen] = useState(false);
	const [selected, setSelected] = useState(initialRating ?? 0);
	const [hovered, setHovered] = useState(0);

	const handleOpenChange = (nextOpen: boolean) => {
		if (nextOpen) {
			setSelected(initialRating ?? 0);
			setHovered(0);
		}
		setOpen(nextOpen);
	};

	const { mutate, isPending } = useMutation(
		api.student.rateSlot.mutationOptions({
			onSuccess: async () => {
				await refetchAPIs([
					api.student.getSlots.queryKey(),
					api.student.getSlot.queryKey({ input: { id: slotId } }),
					api.student.getProgramSchedule.queryKey(),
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
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogTrigger render={children} />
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
						<Button size="sm" variant="neutral" className="md:me-auto">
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
					<Badge variant={"neutral"}>{slotLabel[slot.status]}</Badge>
					{slot.rating != null && (
						<Badge variant={"amber"}>
							<StarIcon className="size-3 fill-current" />
							{slot.rating}/5
						</Badge>
					)}
				</div>
			</ItemContent>
			<ItemMedia>
				<SlotDetailsDialog slot={slot} showJoin={false}>
					<Button size="icon-xs" variant="neutral" aria-label="Class details">
						<EllipsisVerticalIcon />
					</Button>
				</SlotDetailsDialog>
			</ItemMedia>
			<ItemActions className="*:flex-1" style={{ flexBasis: "100%" }}>
				{canRate && (
					<RateSlotDialog slotId={slot.id}>
						<Button size="sm" variant="default">
							<StarIcon />
							Rate class
						</Button>
					</RateSlotDialog>
				)}
				<QuizResultsDialog slot={slot}>
					<Button size="sm" variant="neutral">
						Quiz results
					</Button>
				</QuizResultsDialog>
			</ItemActions>
		</Item>
	);
}

function CurrentSlotItem({ slot }: { slot: SlotRecord }) {
	const canJoin =
		Date.now() >= new Date(slot.startTime).getTime() - JOIN_WINDOW_MS;
	const start = new Date(slot.startTime);
	const relative =
		start.getTime() > Date.now()
			? `in ${getRelateTime(start, true)}`
			: `${getRelateTime(start)} ago`;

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
				<ItemDescription>{`${slotTime(slot)} (${relative})`}</ItemDescription>
				<div className="flex gap-1">
					<Badge variant={"neutral"}>{slotLabel[slot.status]}</Badge>
				</div>
			</ItemContent>
			<ItemMedia variant="icon">
				<CalendarClockIcon />
			</ItemMedia>
			<ItemActions className="*:flex-1" style={{ flexBasis: "100%" }}>
				{canJoin && (
					<Button
						size="sm"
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
				)}
				<SlotDetailsDialog slot={slot}>
					<Button size="sm" variant="neutral">
						Details
					</Button>
				</SlotDetailsDialog>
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

export function isPastSlot(slot: SlotRecord, now: number) {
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
