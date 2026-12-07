"use client";

import { type Availability, dayKeys } from "backend/config";
import { format } from "date-fns";
import { Avatar, AvatarFallback, AvatarImage } from "design/ui/avatar";
import { Badge } from "design/ui/badge";
import { Button } from "design/ui/button";
import { ButtonGroup } from "design/ui/button-group";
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
import { langFlag, langName } from "language-emoji";
import {
	BriefcaseBusinessIcon,
	CalendarDaysIcon,
	CalendarHeartIcon,
	MessageCircleIcon,
	PhoneIcon,
} from "lucide-react";
import { getWhatsappLink } from "utils";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { BadgeGroup } from "../../../_components/badge-group";
import { LoadQuery } from "../../../_components/load-query";
import {
	StudentErrorCard,
	StudentStateCard,
} from "../../../_components/state-card";

type MentorData = NonNullable<API_Returns["common"]["getUser"]>;

export function MentorDetailsDialog({ mentor }: { mentor: MentorData }) {
	const experiences = mentor.teacherData?.experiences ?? [];
	const availability: Partial<Availability> =
		mentor.teacherData?.availability ?? {};
	const availableDays = dayKeys.filter((day) => availability[day]?.enabled);

	return (
		<Dialog>
			<DialogTrigger render={<Button size="icon-sm" variant="violet" />}>
				<CalendarHeartIcon />
			</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>About {mentor.name}</DialogTitle>
					<DialogDescription>
						When you can talk to your mentor, and where they have taught before.
					</DialogDescription>
				</DialogHeader>
				{availableDays.length > 0 ? (
					<ItemGroup>
						{availableDays.map((day) => (
							<Item key={day} size="sm" className="bg-secondary-background">
								<ItemMedia variant="icon">
									<CalendarDaysIcon />
								</ItemMedia>
								<ItemContent>
									<ItemTitle>
										{day.charAt(0).toUpperCase() + day.slice(1)}
									</ItemTitle>
									<ItemDescription>
										{availability[day]?.ranges
											.map((range) => `${range.start} – ${range.end}`)
											.join(", ")}
									</ItemDescription>
								</ItemContent>
							</Item>
						))}
					</ItemGroup>
				) : (
					<Empty>
						<EmptyHeader>
							<EmptyTitle>No free times yet</EmptyTitle>
							<EmptyDescription>
								Your mentor hasn't shared when they are free yet.
							</EmptyDescription>
						</EmptyHeader>
					</Empty>
				)}
				{experiences.length > 0 ? (
					<ItemGroup>
						{experiences.map((experience) => (
							<Item key={`${experience.title}-${experience.startedAt}`}>
								<ItemMedia variant="icon">
									<BriefcaseBusinessIcon />
								</ItemMedia>
								<ItemContent>
									<ItemTitle>{experience.title}</ItemTitle>
									<ItemDescription>
										{experience.organization} ·{" "}
										{format(new Date(experience.startedAt), "MMM yyyy")} –{" "}
										{experience.endedAt
											? format(new Date(experience.endedAt), "MMM yyyy")
											: "Now"}
									</ItemDescription>
									{experience.description ? (
										<ItemDescription>{experience.description}</ItemDescription>
									) : null}
								</ItemContent>
							</Item>
						))}
					</ItemGroup>
				) : null}
				<DialogFooter>
					<DialogClose render={<Button variant="neutral" />}>Close</DialogClose>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

function MentorView({ mentor }: { mentor: MentorData }) {
	const languages = mentor.teacherData?.languages ?? [];
	const mentorFallback = mentor.name.trim().charAt(0).toUpperCase() || "M";

	return (
		<Card>
			<CardHeader>
				<CardTitle>Your Mentor</CardTitle>
				<CardDescription>
					Stuck on something? Your mentor is here to help you.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<Item>
					<ItemMedia>
						<Avatar size="lg">
							<AvatarImage src={mentor.image ?? undefined} alt={mentor.name} />
							<AvatarFallback>{mentorFallback}</AvatarFallback>
						</Avatar>
					</ItemMedia>
					<ItemContent>
						<ItemTitle>{mentor.name}</ItemTitle>
						{languages.length > 0 ? (
							<BadgeGroup>
								{languages.map((language) => (
									<Badge key={language} variant="violet">
										{langFlag(language)} {langName(language)}
									</Badge>
								))}
							</BadgeGroup>
						) : null}
					</ItemContent>
					<ItemActions>
						<ButtonGroup>
							{mentor.phoneNumber ? (
								<Button
									variant="teal"
									size="sm"
									nativeButton={false}
									render={<a href={`tel:${mentor.phoneNumber}`} />}
								>
									<PhoneIcon />
									Call
								</Button>
							) : null}
							{mentor.phoneNumber ? (
								<Button
									variant="teal"
									size="sm"
									nativeButton={false}
									render={
										<a
											href={getWhatsappLink(mentor.phoneNumber)}
											target="_blank"
											rel="noopener noreferrer"
										/>
									}
								>
									<MessageCircleIcon />
									WhatsApp
								</Button>
							) : null}
							<MentorDetailsDialog mentor={mentor} />
						</ButtonGroup>
					</ItemActions>
				</Item>
			</CardContent>
		</Card>
	);
}

function MentorProfile({ mentorId }: { mentorId: string }) {
	return (
		<LoadQuery
			label="Mentor"
			api={api.common.getUser.queryOptions({ input: { id: mentorId } })}
			empty={() => (
				<StudentStateCard
					title="We can't find your mentor"
					description="Ask a grown-up to check with your scheduler."
				/>
			)}
			error={() => (
				<StudentErrorCard
					title="We couldn't load your mentor"
					description="Please try again in a moment."
				/>
			)}
		>
			{(mentor) => <MentorView mentor={mentor} />}
		</LoadQuery>
	);
}

function Mentor({ mentorId }: { mentorId: string | null }) {
	if (!mentorId) {
		return (
			<StudentStateCard
				title="Your mentor is on the way"
				description="You'll meet your mentor here as soon as one is picked for you."
			/>
		);
	}

	return <MentorProfile mentorId={mentorId} />;
}

export function MentorCard() {
	return (
		<LoadQuery
			label="Student Profile"
			api={api.core.self.student.queryOptions()}
			empty={() => <Mentor mentorId={null} />}
			error={() => (
				<StudentErrorCard
					title="We couldn't load your mentor"
					description="Please try again in a moment."
				/>
			)}
		>
			{(student) => <Mentor mentorId={student.mentorId} />}
		</LoadQuery>
	);
}
