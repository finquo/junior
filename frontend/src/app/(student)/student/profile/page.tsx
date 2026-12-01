"use client";

import { format } from "date-fns";
import { langFlag, langName } from "language-emoji";
import {
	CalendarIcon,
	GraduationCapIcon,
	LanguagesIcon,
	MapPinIcon,
	PenIcon,
	UserPenIcon,
	UserRoundIcon,
} from "lucide-react";
import Link from "next/link";
import { BadgeGroup } from "@/components/custom/badge-group";
import Loader from "@/components/loader";
import { PhoneNumberBadge } from "@/components/phone-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { api } from "@/hooks/api";
import { useAuth } from "@/hooks/auth";
import { LoadQuery } from "@/hooks/load";
import { FetchUser } from "@/hooks/user";
import type { API_Returns } from "@/lib/api";
import type { USER } from "@/lib/auth";
import { snakeToTitleCase } from "@/lib/utils";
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
		<div className="grid gap-4 lg:grid-cols-2 lg:items-start">
			<div className="flex flex-col gap-4">
				<Card>
					<CardHeader>
						<CardTitle>Profile</CardTitle>
						<CardDescription>What your student record holds</CardDescription>
						<CardAction>
							<ButtonGroup>
								<Button asChild size="sm">
									<Link href="/student/edit">
										<UserPenIcon />
										Edit Profile
									</Link>
								</Button>
								<Button asChild variant="outline" size="sm">
									<Link href="/student/edit/account">
										<PenIcon />
										Edit Account
									</Link>
								</Button>
							</ButtonGroup>
						</CardAction>
					</CardHeader>
					<CardContent>
						<Item>
							<ItemMedia>
								<Avatar size="lg">
									<AvatarImage src={user.image} alt={user.name} />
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
						<ItemGroup className="lg:grid lg:grid-cols-2">
							<Item variant="muted">
								<ItemMedia variant="icon">
									<UserRoundIcon />
								</ItemMedia>
								<FetchUser
									id={student.mentorId}
									isPending={<Skeleton className="h-4 w-24" />}
									notFound={
										<ItemContent>
											<ItemDescription>Not assigned</ItemDescription>
										</ItemContent>
									}
								>
									{(mentor) => (
										<>
											<ItemContent>
												<ItemTitle>Mentor</ItemTitle>
												<ItemDescription>{mentor.name}</ItemDescription>
											</ItemContent>
											<ItemActions>
												<PhoneNumberBadge
													phoneNumber={mentor.phoneNumber}
													variant={"default"}
												/>
												<Button asChild size="sm">
													<Link href="/student/program">View</Link>
												</Button>
											</ItemActions>
										</>
									)}
								</FetchUser>
							</Item>

							<Item variant="outline">
								<ItemMedia variant="icon">
									<UserRoundIcon />
								</ItemMedia>
								<FetchUser
									id={student.supervisorId}
									isPending={<Skeleton className="h-4 w-24" />}
									notFound={<ItemDescription>Not assigned</ItemDescription>}
								>
									{(supervisor) => (
										<>
											<ItemContent>
												<ItemTitle>Supervisor</ItemTitle>
												<ItemDescription>{supervisor.name}</ItemDescription>
											</ItemContent>
											<ItemActions>
												<PhoneNumberBadge
													phoneNumber={supervisor.phoneNumber}
													variant={"default"}
												/>
											</ItemActions>
										</>
									)}
								</FetchUser>
							</Item>

							{student.schooling ? (
								<Item variant="outline">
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
								<Item variant="outline">
									<ItemMedia variant="icon">
										<LanguagesIcon />
									</ItemMedia>
									<ItemContent>
										<ItemTitle>Languages</ItemTitle>
									</ItemContent>
									<ItemActions>
										<BadgeGroup>
											{languages.map((language) => (
												<Badge key={language} variant="secondary">
													{langFlag(language)} {langName(language)}
												</Badge>
											))}
										</BadgeGroup>
									</ItemActions>
								</Item>
							) : null}

							{address ? (
								<Item variant="outline">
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

							<Item variant="outline">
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
