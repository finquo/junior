"use client";

import {
	ArrowUpRightIcon,
	AudioLinesIcon,
	CalendarClockIcon,
	ClockIcon,
	GraduationCapIcon,
	LanguagesIcon,
	LinkIcon,
	ListChecksIcon,
	PenIcon,
	PhoneOffIcon,
	RefreshCwIcon,
	ScrollTextIcon,
	StarIcon,
	UserRoundIcon,
	VideoIcon,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { sileo as toast } from "sileo";
import { formatLocaleLabel, getDurationFromInterval } from "utils";
import { BadgeGroup } from "@/components/custom/badge-group";
import {
	Timeline,
	TimelineContent,
	TimelineDate,
	TimelineHeader,
	TimelineIndicator,
	TimelineItem,
	TimelineSeparator,
	TimelineTitle,
} from "@/components/reui/timeline";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge, ColorBadge } from "@/components/ui/badge";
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
import {
	DropdownMenuActionItem,
	DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { api, refetchAPIs } from "@/hooks/api";
import { MutationButton } from "@/hooks/button";
import { FetchLesson } from "@/hooks/lesson";
import { RenderWhenRole } from "@/hooks/role";
import { FetchUser } from "@/hooks/user";
import type { API_Returns } from "@/lib/api";
import { getInitials, snakeToTitleCase } from "@/lib/utils";
import { SlotActions } from "./actions";
import { EditMeetingLinkDialog } from "./edit-link";
import { EndMeetingDialog } from "./end-meeting";

type SlotData = NonNullable<API_Returns["core"]["slot"]["get"]>;

const statusVariant: Record<
	string,
	"info" | "success" | "warning" | "destructive" | "secondary"
> = {
	scheduled: "info",
	started: "success",
	rescheduled: "warning",
	request_reschedule: "destructive",
	attended: "secondary",
};

const statusStep: Record<string, number> = {
	scheduled: 1,
	request_reschedule: 1,
	rescheduled: 1,
	started: 2,
	attended: 3,
};

function formatDateTime(value: Date | string | null | undefined) {
	if (!value) return "—";
	return new Date(value).toLocaleString([], {
		dateStyle: "medium",
		timeStyle: "short",
	});
}

function ParticipantItem({
	label,
	userId,
	href,
}: {
	label: string;
	userId?: string | null;
	href: string;
}) {
	if (!userId) {
		return (
			<Item variant="outline">
				<ItemMedia variant="icon">
					<UserRoundIcon />
				</ItemMedia>
				<ItemContent>
					<ItemTitle>{label}</ItemTitle>
					<ItemDescription>Not assigned</ItemDescription>
				</ItemContent>
			</Item>
		);
	}

	return (
		<FetchUser
			id={userId}
			isPending={
				<Item variant="outline">
					<ItemMedia>
						<Skeleton className="size-8 rounded-full" />
					</ItemMedia>
					<ItemContent>
						<ItemTitle>{label}</ItemTitle>
						<Skeleton className="h-3 w-32" />
					</ItemContent>
				</Item>
			}
		>
			{(user) => (
				<Item variant="outline">
					<ItemMedia>
						<Avatar size="sm">
							<AvatarImage src={user.image ?? undefined} alt={user.name} />
							<AvatarFallback>{getInitials(user.name)}</AvatarFallback>
						</Avatar>
					</ItemMedia>
					<ItemContent>
						<ItemTitle>{label}</ItemTitle>
						<ItemDescription>
							{user.name} · {user.email}
						</ItemDescription>
					</ItemContent>
					<ItemActions>
						<Button variant="ghost" size="sm" asChild>
							<Link href={href as "/"}>
								View
								<ArrowUpRightIcon />
							</Link>
						</Button>
					</ItemActions>
				</Item>
			)}
		</FetchUser>
	);
}

function DetailRow({
	icon,
	label,
	value,
}: {
	icon: ReactNode;
	label: string;
	value: ReactNode;
}) {
	return (
		<Item variant="muted">
			<ItemMedia variant="icon">{icon}</ItemMedia>
			<ItemContent>
				<ItemTitle>{label}</ItemTitle>
				<ItemDescription>{value}</ItemDescription>
			</ItemContent>
		</Item>
	);
}

export function SessionProfile({ data }: { data: SlotData }) {
	const start = new Date(data.startTime);
	const expectedEnd = new Date(data.expectedEndTime);
	const durationMinutes = Math.round(
		(expectedEnd.getTime() - start.getTime()) / 60_000,
	);
	const activeStep = statusStep[data.status] ?? 1;
	const rating = "rating" in data ? data.rating : null;

	return (
		<Card>
			<CardHeader>
				<FetchLesson id={data.lessonId}>
					{(lesson) => (
						<>
							<CardTitle>{lesson.name}</CardTitle>
							<CardDescription>Session #{data.id.slice(0, 8)}</CardDescription>
						</>
					)}
				</FetchLesson>
				<BadgeGroup>
					<ColorBadge variant={statusVariant[data.status] ?? "secondary"}>
						{snakeToTitleCase(data.status)}
					</ColorBadge>
					<Badge variant="outline">{durationMinutes} mins</Badge>
					{rating != null && (
						<Badge variant="outline" className="gap-1">
							<StarIcon className="size-3 fill-amber-400 text-amber-400" />
							{rating}/5
						</Badge>
					)}
				</BadgeGroup>

				<CardAction>
					<ButtonGroup>
						<Button size="sm" asChild>
							<a href={`/call/${data.id}`} target="_blank" rel="noreferrer">
								<VideoIcon />
								Open Call
							</a>
						</Button>
						<Button variant="outline" size="sm" asChild>
							<Link href={`/students/${data.studentId}/anwsers` as "/"}>
								<ListChecksIcon />
								Answers
							</Link>
						</Button>
						<RenderWhenRole role={["admin", "scheduler", "qa_auditor"]}>
							<Button variant="outline" size="sm" asChild>
								<Link href={`/slots/${data.id}/media` as "/"}>
									<AudioLinesIcon />
									Report Pipeline
								</Link>
							</Button>
						</RenderWhenRole>

						<SlotActions slot={data}>
							{data.meetingLink && (
								<DropdownMenuItem asChild>
									<a href={data.meetingLink} target="_blank" rel="noreferrer">
										<VideoIcon />
										Join
									</a>
								</DropdownMenuItem>
							)}
							<RenderWhenRole role={["admin", "scheduler", "qa_auditor"]}>
								<DropdownMenuItem asChild>
									<Link href={`/slots/${data.id}/log` as "/"}>
										<ScrollTextIcon />
										Log
									</Link>
								</DropdownMenuItem>
							</RenderWhenRole>
							<RenderWhenRole role={["admin", "scheduler"]}>
								<EditMeetingLinkDialog
									slotId={data.id}
									meetingLink={data.meetingLink}
								>
									<DropdownMenuActionItem>
										<LinkIcon />
										Edit meeting link
									</DropdownMenuActionItem>
								</EditMeetingLinkDialog>
								<EndMeetingDialog slotId={data.id}>
									<DropdownMenuItem variant="destructive">
										<PhoneOffIcon />
										End meeting
									</DropdownMenuItem>
								</EndMeetingDialog>
							</RenderWhenRole>
							<RenderWhenRole role={["teacher"]}>
								<MutationButton
									api={api.core.slot.requestReschedule.mutationOptions({
										onSuccess: () => {
											refetchAPIs([
												api.core.slot.get.queryKey({ input: { id: data.id } }),
												api.core.slot.list.queryKey(),
											]);
											toast.success({ title: "Reschedule requested" });
										},
									})}
									mutate={(mutate) => (
										<DropdownMenuItem
											disabled={data.status === "request_reschedule"}
											onSelect={() => mutate({ id: data.id })}
										>
											<RefreshCwIcon />
											Request Reschedule
										</DropdownMenuItem>
									)}
									isPending={
										<DropdownMenuItem disabled>
											<Spinner />
											Requesting
										</DropdownMenuItem>
									}
								/>
							</RenderWhenRole>
						</SlotActions>
					</ButtonGroup>
				</CardAction>
			</CardHeader>

			<CardContent className="columns-1 lg:columns-2">
				<Card size="sm">
					<CardHeader>
						<CardTitle>Session Progress</CardTitle>
						<CardDescription>
							Current lifecycle stage of this session.
						</CardDescription>
					</CardHeader>
					<CardContent>
						<Timeline defaultValue={activeStep}>
							<TimelineItem step={1}>
								<TimelineIndicator />
								<TimelineSeparator />
								<TimelineHeader>
									<TimelineDate>{formatDateTime(start)}</TimelineDate>
									<TimelineTitle>Scheduled</TimelineTitle>
								</TimelineHeader>
								<TimelineContent>
									Session booked for {durationMinutes} minutes.
								</TimelineContent>
							</TimelineItem>
							<TimelineItem step={2}>
								<TimelineIndicator />
								<TimelineSeparator />
								<TimelineHeader>
									<TimelineTitle>Started</TimelineTitle>
								</TimelineHeader>
								<TimelineContent>
									Teacher and student joined the live session.
								</TimelineContent>
							</TimelineItem>
							<TimelineItem step={3}>
								<TimelineIndicator />
								<TimelineHeader>
									<TimelineDate>{formatDateTime(data.endTime)}</TimelineDate>
									<TimelineTitle>Attended</TimelineTitle>
								</TimelineHeader>
								<TimelineContent>Session marked as completed.</TimelineContent>
							</TimelineItem>
						</Timeline>
					</CardContent>
				</Card>

				<Card size="sm">
					<CardHeader>
						<CardTitle>Participants</CardTitle>
						<CardDescription>People involved in this session.</CardDescription>
					</CardHeader>
					<CardContent>
						<ItemGroup>
							<ParticipantItem
								label="Student"
								userId={data.studentId}
								href={`/students/${data.studentId}`}
							/>
							<ParticipantItem
								label="Teacher"
								userId={data.teacherId}
								href={`/teachers/${data.teacherId}`}
							/>
							<ParticipantItem
								label="Scheduler"
								userId={data.schedulerId}
								href={`/schedulers/${data.schedulerId}`}
							/>
						</ItemGroup>
					</CardContent>
				</Card>
				<Card size="sm">
					<CardHeader>
						<CardTitle>Schedule</CardTitle>
						<CardDescription>Timing details for this session.</CardDescription>
					</CardHeader>
					<CardContent>
						<ItemGroup>
							<DetailRow
								icon={<CalendarClockIcon />}
								label="Start Time"
								value={formatDateTime(start)}
							/>
							<DetailRow
								icon={<ClockIcon />}
								label="Expected End"
								value={formatDateTime(expectedEnd)}
							/>
							<DetailRow
								icon={<ClockIcon />}
								label="Actual End"
								value={formatDateTime(data.endTime)}
							/>
							<DetailRow
								icon={<ClockIcon />}
								label="Duration"
								value={`${durationMinutes} minutes`}
							/>
							<DetailRow
								icon={<CalendarClockIcon />}
								label="Created"
								value={formatDateTime(data.createdAt)}
							/>
							<DetailRow
								icon={<StarIcon />}
								label="Student Rating"
								value={
									rating != null ? (
										<span className="inline-flex items-center gap-1">
											{[1, 2, 3, 4, 5].map((star) => (
												<StarIcon
													key={star}
													className={
														star <= rating
															? "size-3.5 fill-amber-400 text-amber-400"
															: "size-3.5 text-muted-foreground/40"
													}
												/>
											))}
											<span className="ml-1">{rating}/5</span>
										</span>
									) : (
										"Not rated yet"
									)
								}
							/>
						</ItemGroup>
					</CardContent>
				</Card>

				<Card size="sm">
					<CardHeader>
						<CardTitle>Lesson</CardTitle>
						<CardDescription>
							Curriculum covered in this session.
						</CardDescription>
						<CardAction>
							<Button variant="outline" size="sm" asChild>
								<Link href={`/lessons/${data.lessonId}` as "/"}>
									Open Lesson
									<ArrowUpRightIcon />
								</Link>
							</Button>
						</CardAction>
					</CardHeader>
					<CardContent>
						<FetchLesson
							id={data.lessonId}
							isPending={
								<Item variant="muted">
									<ItemContent>
										<ItemTitle>Loading lesson…</ItemTitle>
									</ItemContent>
								</Item>
							}
							notFound={
								<Item variant="muted">
									<ItemContent>
										<ItemTitle>Lesson not found</ItemTitle>
									</ItemContent>
								</Item>
							}
						>
							{(lesson) => (
								<ItemGroup>
									<Item variant="muted">
										<ItemMedia variant="icon">
											<GraduationCapIcon />
										</ItemMedia>
										<ItemContent>
											<ItemTitle>{lesson.name}</ItemTitle>
											<ItemDescription>
												{lesson.description ?? "No description"}
											</ItemDescription>
										</ItemContent>
										<Badge variant="secondary">
											{formatLocaleLabel(lesson.language)}
										</Badge>
									</Item>
									<DetailRow
										icon={<LanguagesIcon />}
										label="Program"
										value={lesson.programInfo?.name ?? lesson.program}
									/>
									<DetailRow
										icon={<ClockIcon />}
										label="Lesson Duration"
										value={
											lesson.period
												? `${getDurationFromInterval(lesson.period)} minutes`
												: "—"
										}
									/>
								</ItemGroup>
							)}
						</FetchLesson>
					</CardContent>
				</Card>

				{data.meetingLink && (
					<Card size="sm">
						<CardHeader>
							<CardTitle>Meeting Link</CardTitle>
							<CardDescription>
								Share this link with participants to join the session.
							</CardDescription>
							<RenderWhenRole role={["admin", "scheduler"]}>
								<CardAction>
									<EditMeetingLinkDialog
										slotId={data.id}
										meetingLink={data.meetingLink}
									>
										<Button variant="outline" size="sm">
											<PenIcon />
											Edit
										</Button>
									</EditMeetingLinkDialog>
								</CardAction>
							</RenderWhenRole>
						</CardHeader>
						<CardContent>
							<Separator />
							<ButtonGroup>
								<Button variant="outline" size="sm" asChild>
									<a href={data.meetingLink} target="_blank" rel="noreferrer">
										<VideoIcon />
										Join Meeting
									</a>
								</Button>
								<Button variant="ghost" size="sm" asChild>
									<a href={data.meetingLink} target="_blank" rel="noreferrer">
										{data.meetingLink}
									</a>
								</Button>
							</ButtonGroup>
						</CardContent>
					</Card>
				)}
			</CardContent>
		</Card>
	);
}
