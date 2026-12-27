"use client";

import { lessonReportFields } from "backend/config";
import {
	BookOpenIcon,
	CalendarIcon,
	ClockIcon,
	EyeIcon,
	FileTextIcon,
	GraduationCapIcon,
	LanguagesIcon,
	ListChecksIcon,
	PenIcon,
	TrashIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
	formatLocaleLabel,
	getDurationFromInterval,
	getLocaleName,
} from "utils";
import { CopyButton } from "@/components/copy";
import { BadgeGroup } from "@/components/custom/badge-group";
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
	Item,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RenderWhenRole } from "@/hooks/role";
import type { API_Returns } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { DeleteLessonDialog } from "./delete-dialog";
import { EditLessonDrawer } from "./edit-drawer";
import { EditLessonReportDialog } from "./edit-report-dialog";
import { LessonFilesCard } from "./files";
import { LessonQuizTab } from "./lesson-quiz";

type LessonData = NonNullable<API_Returns["core"]["lesson"]["get"]>;

export function LessonProfile({ data }: { data: LessonData }) {
	const router = useRouter();
	const quiz = data.quiz ?? [];
	const program = data.programInfo?.name ?? data.program;

	return (
		<Card>
			<CardHeader>
				<CardTitle>{data.name}</CardTitle>
				<CardDescription>
					{data.description ?? "No description provided for this lesson."}
				</CardDescription>
				<BadgeGroup>
					<Badge variant="secondary">{formatLocaleLabel(data.language)}</Badge>
					<ColorBadge variant="info">{program}</ColorBadge>
					<Badge variant="outline">
						{data.period ? `${getDurationFromInterval(data.period)} mins` : "—"}
					</Badge>
				</BadgeGroup>

				<CardAction>
					<ButtonGroup>
						<CopyButton
							text={() => data.id}
							label="Lesson ID"
							variant="outline"
							size="sm"
						/>
						<RenderWhenRole role={["admin", "scheduler"]}>
							<EditLessonDrawer lesson={data}>
								<Button variant="outline" size="sm">
									<PenIcon />
									Edit
								</Button>
							</EditLessonDrawer>
						</RenderWhenRole>
						<RenderWhenRole role={["admin", "scheduler"]}>
							<DeleteLessonDialog
								lesson={data}
								onDeleted={() => router.push("/lessons")}
							>
								<Button variant="destructive" size="sm">
									<TrashIcon />
									Delete
								</Button>
							</DeleteLessonDialog>
						</RenderWhenRole>
					</ButtonGroup>
				</CardAction>
			</CardHeader>

			<CardContent>
				<Tabs defaultValue="overview">
					<TabsList>
						<TabsTrigger value="overview">
							<BookOpenIcon />
							Overview
						</TabsTrigger>
						<TabsTrigger value="quiz">
							<ListChecksIcon />
							Quiz
						</TabsTrigger>
						<RenderWhenRole role={["admin", "scheduler"]}>
							<TabsTrigger value="report">
								<FileTextIcon />
								Report
							</TabsTrigger>
						</RenderWhenRole>
					</TabsList>

					<TabsContent value="overview" className="flex flex-col gap-4">
						<Card size="sm">
							<CardHeader>
								<CardTitle>Lesson Details</CardTitle>
								<CardDescription>
									Curriculum metadata for this lesson.
								</CardDescription>
							</CardHeader>
							<CardContent>
								<ItemGroup>
									<Item variant="muted">
										<ItemMedia variant="icon">
											<LanguagesIcon />
										</ItemMedia>
										<ItemContent>
											<ItemTitle>Language</ItemTitle>
											<ItemDescription>
												{getLocaleName(data.language)}
											</ItemDescription>
										</ItemContent>
									</Item>
									<Item variant="muted">
										<ItemMedia variant="icon">
											<GraduationCapIcon />
										</ItemMedia>
										<ItemContent>
											<ItemTitle>Program</ItemTitle>
											<ItemDescription>{program}</ItemDescription>
										</ItemContent>
									</Item>
									<Item variant="muted">
										<ItemMedia variant="icon">
											<ClockIcon />
										</ItemMedia>
										<ItemContent>
											<ItemTitle>Duration</ItemTitle>
											<ItemDescription>
												{data.period
													? `${getDurationFromInterval(data.period)} minutes`
													: "—"}
											</ItemDescription>
										</ItemContent>
									</Item>
									<Item variant="muted">
										<ItemMedia variant="icon">
											<ListChecksIcon />
										</ItemMedia>
										<ItemContent>
											<ItemTitle>Quiz Questions</ItemTitle>
											<ItemDescription>{quiz.length}</ItemDescription>
										</ItemContent>
									</Item>
									<Item variant="muted">
										<ItemMedia variant="icon">
											<CalendarIcon />
										</ItemMedia>
										<ItemContent>
											<ItemTitle>Created</ItemTitle>
											<ItemDescription>
												{formatDate(data.createdAt)}
											</ItemDescription>
										</ItemContent>
									</Item>
									<Item variant="muted">
										<ItemMedia variant="icon">
											<CalendarIcon />
										</ItemMedia>
										<ItemContent>
											<ItemTitle>Last Updated</ItemTitle>
											<ItemDescription>
												{formatDate(data.updatedAt)}
											</ItemDescription>
										</ItemContent>
									</Item>
								</ItemGroup>
							</CardContent>
						</Card>

						<LessonFilesCard lessonId={data.id} />
					</TabsContent>

					<TabsContent value="quiz" className="flex flex-col gap-4">
						<LessonQuizTab lessonId={data.id} quiz={quiz} />
					</TabsContent>

					<RenderWhenRole role={["admin", "scheduler"]}>
						<TabsContent value="report">
							<Card size="sm">
								<CardHeader>
									<CardTitle>Report Defaults</CardTitle>
									<CardDescription>
										Default report keys used as primary data when rendering the
										session PDF.
									</CardDescription>
									<CardAction>
										<ButtonGroup>
											{data.report && (
												<Button asChild variant="outline" size="sm">
													<a
														href={`/analytics/lessons/${data.id}` as "/"}
														target="_blank"
														rel="noreferrer"
													>
														<EyeIcon />
														View PDF
													</a>
												</Button>
											)}
											<EditLessonReportDialog lesson={data}>
												<Button variant="outline" size="sm">
													<PenIcon />
													Edit Report
												</Button>
											</EditLessonReportDialog>
										</ButtonGroup>
									</CardAction>
								</CardHeader>
								<CardContent>
									{!data.report ? (
										<p className="text-muted-foreground text-sm">
											No default report fields set. Click Edit Report to add
											defaults.
										</p>
									) : (
										<ItemGroup>
											{lessonReportFields.map(({ key, label }) => {
												const items = data.report?.[key];
												if (!items?.length) return null;
												return (
													<Item key={key} variant="muted">
														<ItemContent>
															<ItemTitle>{label}</ItemTitle>
															<ItemDescription>
																{items.join(" • ")}
															</ItemDescription>
														</ItemContent>
													</Item>
												);
											})}
											{data.report.buzzwords?.length ? (
												<Item variant="muted">
													<ItemContent>
														<ItemTitle>Buzzwords</ItemTitle>
														<ItemDescription>
															{data.report.buzzwords
																.map((bw) => `${bw.word} (${bw.weight})`)
																.join(" • ")}
														</ItemDescription>
													</ItemContent>
												</Item>
											) : null}
										</ItemGroup>
									)}
								</CardContent>
							</Card>
						</TabsContent>
					</RenderWhenRole>
				</Tabs>
			</CardContent>
		</Card>
	);
}
