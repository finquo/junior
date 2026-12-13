"use client";

import { format } from "date-fns";
import { Avatar, AvatarFallback, AvatarImage } from "design/ui/avatar";
import { Badge } from "design/ui/badge";
import { Button } from "design/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "design/ui/item";
import { Skeleton } from "design/ui/skeleton";
import { langFlag, langName } from "language-emoji";
import {
	CalendarIcon,
	GraduationCapIcon,
	LanguagesIcon,
	MapPinIcon,
	MessageCircleIcon,
	MessageSquarePlusIcon,
	UserPenIcon,
	UserRoundIcon,
} from "lucide-react";
import Link from "next/link";
import { getWhatsappLink } from "utils";
import { api } from "@/hooks/api";
import { useAuth } from "@/hooks/auth";
import type { API_Returns } from "@/lib/api";
import type { USER } from "@/lib/auth";
import { snakeToTitleCase } from "@/lib/utils";
import { BadgeGroup } from "../../_components/badge-group";
import { FeedbackDialog } from "../../_components/feedback-dialog";
import { LoadQuery } from "../../_components/load-query";
import { Loader } from "../../_components/loader";
import { PhoneNumberBadge } from "../../_components/phone-badge";
import { MentorDetailsDialog } from "../program/_components/mentor";
import {
	StudentErrorCard,
	StudentStateCard,
} from "../../_components/state-card";
import { SettingsCard } from "./_components/settings";

type StudentProfile = NonNullable<API_Returns["core"]["self"]["student"]>;

function ProfileView({
	user,
	student,
}: {
	user: USER;
	student: StudentProfile;
}) {
	const address = student.address;
	const languages = student.languages ?? [];
	const userFallback = user.name.trim().charAt(0).toUpperCase() || "U";

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-col gap-4">
				<Card>
					<CardHeader>
						<CardTitle>Profile</CardTitle>
						<CardDescription>What your student record holds</CardDescription>
						<CardAction className="flex items-center gap-2">
							<FeedbackDialog type="dashboard">
								<Button size="sm" variant="neutral">
									<MessageSquarePlusIcon />
									Feedback
								</Button>
							</FeedbackDialog>
							<Button
								size="sm"
								nativeButton={false}
								render={<Link href="/student/edit" />}
							>
								<UserPenIcon />
								Edit Profile
							</Button>
						</CardAction>
					</CardHeader>
					<CardContent>
						<Item>
							<ItemMedia>
								<Avatar size="lg">
									<AvatarImage src={user.image ?? undefined} alt={user.name} />
									<AvatarFallback>{userFallback}</AvatarFallback>
								</Avatar>
							</ItemMedia>
							<ItemContent>
								<ItemTitle>{user.name}</ItemTitle>
								<ItemDescription>{user.email}</ItemDescription>
							</ItemContent>
						</Item>
					</CardContent>
				</Card>

				<Card>
					<CardContent>
						<ItemGroup>
							{student.mentorId ? (
								<LoadQuery
									label="Mentor"
									skeleton={{ className: "h-16 w-full" }}
									api={api.common.getUser.queryOptions({
										input: { id: student.mentorId },
									})}
								>
									{(mentor) => (
										<Item className="bg-secondary-background">
											<ItemMedia variant="icon">
												<UserRoundIcon />
											</ItemMedia>
											<ItemContent>
												<ItemTitle>Mentor</ItemTitle>
												<ItemDescription>{mentor.name}</ItemDescription>
											</ItemContent>
											<ItemActions>
												<PhoneNumberBadge phoneNumber={mentor.phoneNumber} />
												{mentor.phoneNumber ? (
													<Button
														variant="teal"
														size="icon-sm"
														nativeButton={false}
														render={
															<a
																href={getWhatsappLink(mentor.phoneNumber)}
																target="_blank"
																rel="noopener noreferrer"
																aria-label={`Message ${mentor.name} on WhatsApp`}
															/>
														}
													>
														<MessageCircleIcon />
													</Button>
												) : null}
												<MentorDetailsDialog mentor={mentor} />
											</ItemActions>
										</Item>
									)}
								</LoadQuery>
							) : null}

							{student.supervisorId ? (
								<LoadQuery
									label="Supervisor"
									skeleton={{ className: "h-16 w-full" }}
									api={api.common.getUser.queryOptions({
										input: { id: student.supervisorId },
									})}
								>
									{(supervisor) => (
										<Item>
											<ItemMedia variant="icon">
												<UserRoundIcon />
											</ItemMedia>
											<ItemContent>
												<ItemTitle>Supervisor</ItemTitle>
												<ItemDescription>{supervisor.name}</ItemDescription>
											</ItemContent>
											<ItemActions>
												<PhoneNumberBadge
													phoneNumber={supervisor.phoneNumber}
												/>
												{supervisor.phoneNumber ? (
													<Button
														variant="teal"
														size="icon-sm"
														nativeButton={false}
														render={
															<a
																href={getWhatsappLink(supervisor.phoneNumber)}
																target="_blank"
																rel="noopener noreferrer"
																aria-label={`Message ${supervisor.name} on WhatsApp`}
															/>
														}
													>
														<MessageCircleIcon />
													</Button>
												) : null}
											</ItemActions>
										</Item>
									)}
								</LoadQuery>
							) : null}

							{student.schooling ? (
								<Item>
									<ItemMedia variant="icon">
										<GraduationCapIcon />
									</ItemMedia>
									<ItemContent>
										<ItemTitle>Schooling</ItemTitle>
										<ItemDescription>
											{snakeToTitleCase(student.schooling)}
										</ItemDescription>
									</ItemContent>
								</Item>
							) : null}

							{languages.length > 0 ? (
								<Item>
									<ItemMedia variant="icon">
										<LanguagesIcon />
									</ItemMedia>
									<ItemContent>
										<ItemTitle>Languages</ItemTitle>
									</ItemContent>
									<ItemActions>
										<BadgeGroup>
											{languages.map((language) => (
												<Badge key={language} variant="violet">
													{langFlag(language)} {langName(language)}
												</Badge>
											))}
										</BadgeGroup>
									</ItemActions>
								</Item>
							) : null}

							{address ? (
								<Item>
									<ItemMedia variant="icon">
										<MapPinIcon />
									</ItemMedia>
									<ItemContent>
										<ItemTitle>Address</ItemTitle>
										<ItemDescription>
											{[
												address.line1,
												address.line2,
												address.city,
												address.state,
												address.postalCode,
												address.country,
											]
												.filter(Boolean)
												.join(", ")}
										</ItemDescription>
									</ItemContent>
								</Item>
							) : null}

							<Item>
								<ItemMedia variant="icon">
									<CalendarIcon />
								</ItemMedia>
								<ItemContent>
									<ItemTitle>Member Since</ItemTitle>
									<ItemDescription>
										{format(new Date(student.createdAt), "MMMM d, yyyy")}
									</ItemDescription>
								</ItemContent>
							</Item>
						</ItemGroup>
					</CardContent>
				</Card>
			</div>

			<SettingsCard />
		</div>
	);
}

export default function Page() {
	const { data: user } = useAuth<true>();

	if (!user) return <Loader />;

	return (
		<LoadQuery
			label="Student Profile"
			api={api.core.self.student.queryOptions()}
			empty={() => (
				<StudentStateCard
					title="Profile not found"
					description="We couldn't find your profile. Please ask your scheduler for help."
				/>
			)}
			error={() => (
				<StudentErrorCard
					title="We couldn't load your profile"
					description="Please try again in a moment."
				/>
			)}
		>
			{(student) => <ProfileView user={user} student={student} />}
		</LoadQuery>
	);
}
