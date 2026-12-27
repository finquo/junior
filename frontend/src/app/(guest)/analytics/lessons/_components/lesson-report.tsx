import type { InferRouterOutputs } from "@orpc/server";
import type { analyticsRouter } from "backend/api";
import { Document, Page, Text, View } from "@/lib/pdf-primitives";
import { SlotSummaryPageTwo } from "../../slots/_components/slot-summary-page-two";
import {
	body,
	Card,
	Dot,
	FONT,
	Label,
	PAGE_SIZE,
	PageFooter,
	PageHeader,
	pageStyle,
	SectionHeading,
	THEME,
} from "../../slots/_components/theme";
import { TopicsTimeline } from "../../slots/_components/topics-timeline";

type LessonReportData = InferRouterOutputs<
	typeof analyticsRouter
>["lessonReport"];

export const LessonReport = ({ data }: { data: LessonReportData }) => {
	const { lesson, nextLesson, program } = data;
	const report = lesson.report;

	const topics = report.topicsCovered ?? [];
	const highlights = report.highlights ?? [];
	const nextLessonName =
		nextLesson?.name ?? "No lessons, program has been completed";

	return (
		<Document title={lesson.name} style={{ margin: 0, padding: 0 }}>
			<Page size={PAGE_SIZE} style={pageStyle}>
				<PageHeader right="Lesson report" />

				<View style={{ gap: 3 }}>
					<Label>Lesson</Label>
					<Text
						style={{ color: THEME.ink, fontFamily: FONT.serif, fontSize: 30 }}
					>
						{lesson.name}
					</Text>
					<Text style={{ color: THEME.muted, fontSize: 7.5, marginTop: 4 }}>
						{program?.name ?? "Not provided"}
					</Text>
				</View>

				{topics.length > 0 && (
					<View>
						<SectionHeading hint={`${topics.length} threads`}>
							Topics covered
						</SectionHeading>
						<TopicsTimeline root={lesson.name} topics={topics} />
					</View>
				)}

				{highlights.length > 0 && (
					<View>
						<SectionHeading hint="what to expect">Highlights</SectionHeading>
						<Card>
							<View style={{ gap: 7 }}>
								{highlights.map((item, index) => (
									<View
										key={index as number}
										style={{ flexDirection: "row", gap: 8 }}
									>
										<Dot color={THEME.amber} size={4} style={{ marginTop: 3 }} />
										<Text style={body}>{item}</Text>
									</View>
								))}
							</View>
						</Card>
					</View>
				)}

				<View style={{ flex: 1 }} />
				<PageFooter left="Finquo Junior" page="Page 1 / 2" />
			</Page>

			<SlotSummaryPageTwo
				footer="Finquo Junior · lesson overview"
				nextLessonName={nextLessonName}
				summary={{
					activitiesDone: report.activitiesDone ?? [],
					buzzwords: report.buzzwords ?? [],
					homework: report.homework ?? [],
					learningOutcomes: report.learningOutcomes ?? [],
				}}
			/>
		</Document>
	);
};
