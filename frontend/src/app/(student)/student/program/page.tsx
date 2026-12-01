"use client";

import { langFlag, langName } from "language-emoji";
import { BookOpenIcon, PackageIcon } from "lucide-react";
import { formatTimeString } from "utils";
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
import { api } from "@/hooks/api";
import { LoadQuery } from "@/hooks/load";
import type { API_Returns } from "@/lib/api";
import {
	StudentErrorCard,
	StudentStateCard,
} from "../../_components/state-card";

type ProgramData = NonNullable<API_Returns["student"]["getProgram"]>;
type LessonRecord = API_Returns["student"]["getLessons"][number];

function LessonsView({ lessons }: { lessons: LessonRecord[] }) {
	if (lessons.length === 0) {
		return (
			<Empty>
				<EmptyHeader>
					<EmptyMedia variant="icon">
						<BookOpenIcon />
					</EmptyMedia>
					<EmptyTitle>No lessons yet</EmptyTitle>
					<EmptyDescription>
						Lessons will appear here once your program is set up.
					</EmptyDescription>
				</EmptyHeader>
			</Empty>
		);
	}

	return (
		<ItemGroup>
			{lessons.map((lesson) => {
				const statusVariant = lesson.attended ? "success" : "outline";
				const statusLabel = lesson.attended ? "Attended" : "Upcoming";
				const details = [
					lesson.description,
					`${langFlag(lesson.language)} ${langName(lesson.language)}`,
					lesson.period ? formatTimeString(lesson.period) : undefined,
				]
					.filter(Boolean)
					.join(" · ");

				return (
					<Item key={lesson.id} variant="outline">
						<ItemMedia variant="icon">
							<BookOpenIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>
								{`Lesson ${lesson.position}: ${lesson.name}`}
							</ItemTitle>
							{details ? <ItemDescription>{details}</ItemDescription> : null}
						</ItemContent>
						<ItemActions>
							<Badge variant={statusVariant}>{statusLabel}</Badge>
						</ItemActions>
					</Item>
				);
			})}
		</ItemGroup>
	);
}

function ProgramView({
	program,
	lessons,
}: {
	program: ProgramData;
	lessons: LessonRecord[];
}) {
	const attendedCount = lessons.filter((lesson) => lesson.attended).length;
	const progressValue =
		lessons.length > 0 ? (attendedCount / lessons.length) * 100 : 0;
	const lessonCountLabel = (count: number) => {
		if (count === 1) return "lesson";
		return "lessons";
	};

	return (
		<Card>
			<CardHeader>
				<CardTitle>{program.name}</CardTitle>
				{program.description ? (
					<CardDescription>{program.description}</CardDescription>
				) : null}
				<CardAction>
					<Dialog>
						<DialogTrigger asChild>
							<Button>
								<PackageIcon />
							</Button>
						</DialogTrigger>
						<DialogContent>
							<DialogHeader>
								<DialogTitle>Materials</DialogTitle>
								<DialogDescription>
									List and order of worksheets and other utilities provided with
									this program
								</DialogDescription>
							</DialogHeader>
							<ItemGroup>
								{program.materials.map((material) => (
									<Item key={material.id} variant="muted">
										<ItemMedia variant="icon">
											<PackageIcon />
										</ItemMedia>
										<ItemContent>
											<ItemTitle>{material.name}</ItemTitle>
										</ItemContent>
										<ItemActions>
											<Badge>
												{material.lessons.length}{" "}
												{lessonCountLabel(material.lessons.length)}
											</Badge>
										</ItemActions>
									</Item>
								))}
							</ItemGroup>
						</DialogContent>
					</Dialog>
				</CardAction>
			</CardHeader>
			<CardContent>
				<ItemGroup>
					<Item variant="muted">
						<ItemContent>
							<ItemTitle>Progress</ItemTitle>
							<ItemDescription>
								{attendedCount} of {lessons.length} lessons attended
							</ItemDescription>
						</ItemContent>
						<ItemActions>
							<Progress value={progressValue} className="w-32" />
						</ItemActions>
					</Item>
				</ItemGroup>
			</CardContent>
		</Card>
	);
}

export default function Page() {
	return (
		<div className="space-y-4">
			<LoadQuery
				label="Program"
				api={api.student.getProgram.queryOptions()}
				empty={() => (
					<StudentStateCard
						title="No program yet"
						description="Your program will appear here once it is assigned to you."
					/>
				)}
				error={() => (
					<StudentErrorCard
						title="We couldn't load your program"
						description="Please try again in a moment."
					/>
				)}
			>
				{(program) => (
					<LoadQuery
						label="Lessons"
						api={api.student.getLessons.queryOptions()}
						empty={() => <ProgramView program={program} lessons={[]} />}
						error={() => (
							<StudentErrorCard
								title="We couldn't load your lessons"
								description="Please try again in a moment."
							/>
						)}
					>
						{(lessons) => (
							<>
								<ProgramView program={program} lessons={lessons} />
								<Card>
									<CardHeader>
										<CardTitle>Lessons</CardTitle>
										<CardDescription>
											Order of Lessons in this program
										</CardDescription>
									</CardHeader>
									<CardContent>
										<LessonsView lessons={lessons} />
									</CardContent>
								</Card>
							</>
						)}
					</LoadQuery>
				)}
			</LoadQuery>
		</div>
	);
}
