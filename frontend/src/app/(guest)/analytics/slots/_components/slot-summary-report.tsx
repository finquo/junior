import type { InferRouterOutputs } from "@orpc/server";
import type { analyticsRouter } from "backend/api";
import { formatHoursMinutes } from "utils";
import { Document, Page, Text, View } from "@/lib/pdf-primitives";
import { SlotSummaryPageTwo } from "./slot-summary-page-two";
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
} from "./theme";
import { TopicsTimeline } from "./topics-timeline";
import { VoiceBalance } from "./voice-balance";

export { SLOT_REPORT_LOGO_SRC } from "./theme";

type SlotReportData = InferRouterOutputs<typeof analyticsRouter>["slotReport"];

const NOT_PROVIDED = "Not provided";

const formatDate = (value: Date | string) =>
	new Date(value).toLocaleDateString("en-IN", {
		day: "numeric",
		month: "short",
		timeZone: "Asia/Kolkata",
		weekday: "short",
		year: "numeric",
	});

const formatTime = (value: Date | string) =>
	new Date(value).toLocaleTimeString("en-IN", {
		hour: "numeric",
		minute: "2-digit",
		timeZone: "Asia/Kolkata",
	});

const caption = {
	color: THEME.muted,
	fontFamily: FONT.mono,
	fontSize: 5.5,
	letterSpacing: 0.8,
	marginTop: 6,
	textTransform: "uppercase",
} as const;

export const SlotSummaryReport = ({ data }: { data: SlotReportData }) => {
	const { summary, slot, program, nextLesson, history } = data;

	const studentName = slot.student?.user?.name ?? NOT_PROVIDED;
	const studentFirstName = studentName.split(" ")[0] ?? studentName;
	const teacherName = slot.teacher?.user?.name ?? NOT_PROVIDED;
	const lessonName = slot.lesson?.name ?? NOT_PROVIDED;
	const programName = program?.name ?? NOT_PROVIDED;
	const nextLessonName =
		nextLesson?.name ?? "No lessons, program has been completed";

	const startMs = new Date(slot.startTime).getTime();
	const endMs = new Date(slot.endTime ?? slot.expectedEndTime).getTime();
	const durationMinutes = Math.round((endMs - startMs) / 60000);

	const questions = summary.participation.teacherQuestionCount;
	const answers = summary.participation.studentMeaningfulAnswerCount;
	const answerPercent =
		questions > 0 ? Math.min(100, Math.round((answers / questions) * 100)) : 0;

	const historyData = [...history]
		.sort(
			(a, b) =>
				new Date(a.startTime).getTime() - new Date(b.startTime).getTime(),
		)
		.map((item) => ({
			label: new Date(item.startTime).toLocaleDateString("en-IN", {
				day: "numeric",
				month: "short",
				timeZone: "Asia/Kolkata",
			}),
			value: item.studentPercentage,
		}));

	const previous = historyData.at(-2)?.value;
	const change =
		previous === undefined
			? undefined
			: summary.voiceBalance.studentPercentage - previous;
	const delta =
		change === undefined
			? undefined
			: `${change >= 0 ? "+" : ""}${change} vs last`;

	const facts = [
		{ label: "Date", value: formatDate(slot.startTime) },
		{ label: "Time", value: formatTime(slot.startTime) },
		{ label: "Duration", value: formatHoursMinutes(durationMinutes) },
		{ label: "Mentor", value: teacherName },
	];

	return (
		<Document title={lessonName} style={{ margin: 0, padding: 0 }}>
			<Page size={PAGE_SIZE} style={pageStyle}>
				<PageHeader right="Session report · Confidential to parent" />

				<View style={{ gap: 3 }}>
					<Label>Student</Label>
					<Text
						style={{ color: THEME.ink, fontFamily: FONT.serif, fontSize: 30 }}
					>
						{studentName}
					</Text>
					<Text
						style={{
							color: THEME.ink,
							fontFamily: FONT.serif,
							fontSize: 16,
							marginTop: 6,
						}}
					>
						{lessonName}
					</Text>
					<Text style={{ color: THEME.muted, fontSize: 7.5, marginTop: 4 }}>
						{programName}
					</Text>
				</View>

				<View
					style={{
						backgroundColor: THEME.surface,
						borderColor: THEME.line,
						borderWidth: 0.75,
						flexDirection: "row",
					}}
				>
					{facts.map((fact, index) => (
						<View
							key={fact.label}
							style={{
								borderColor: THEME.line,
								borderLeftWidth: index === 0 ? 0 : 0.75,
								flex: 1,
								padding: 10,
							}}
						>
							<Label>{fact.label}</Label>
							<Text
								style={{ color: THEME.ink, fontSize: 8.5, fontWeight: 500 }}
							>
								{fact.value}
							</Text>
						</View>
					))}
				</View>

				<View>
					<SectionHeading hint="who did the talking">
						Voice balance
					</SectionHeading>
					<VoiceBalance
						delta={delta}
						durationSeconds={durationMinutes * 60}
						history={historyData}
						studentName={studentFirstName}
						studentPercent={summary.voiceBalance.studentPercentage}
						teacherName="Mentor"
						teacherPercent={summary.voiceBalance.teacherPercentage}
					/>
				</View>

				<View>
					<SectionHeading>Participation</SectionHeading>
					<View style={{ flexDirection: "row", gap: 10 }}>
						<Card style={{ flex: 1 }}>
							<Label>Questions asked by mentor</Label>
							<Text style={{ fontSize: 22, fontWeight: 500 }}>
								{String(questions)}
							</Text>
							<Text style={caption}>
								Prompts, checks and open questions during the session.
							</Text>
						</Card>
						<Card style={{ flex: 1 }}>
							<Label>Meaningful answers given</Label>
							<View
								style={{ alignItems: "flex-end", flexDirection: "row", gap: 3 }}
							>
								<Text style={{ fontSize: 22, fontWeight: 500 }}>
									{String(answers)}
								</Text>
								<Text
									style={{ color: THEME.muted, fontSize: 11, marginBottom: 2 }}
								>
									{`/ ${questions}`}
								</Text>
							</View>
							<View
								style={{
									backgroundColor: THEME.line,
									borderRadius: 2,
									height: 3,
									marginTop: 4,
								}}
							>
								<View
									style={{
										backgroundColor: THEME.amber,
										borderRadius: 2,
										height: 3,
										width: `${answerPercent}%`,
									}}
								/>
							</View>
							<Text style={caption}>
								{`${answerPercent}% of answers showed reasoning, not just yes/no.`}
							</Text>
						</Card>
					</View>
				</View>

				<View>
					<SectionHeading hint={`${summary.topicsCovered.length} threads`}>
						Topics covered
					</SectionHeading>
					<TopicsTimeline root={lessonName} topics={summary.topicsCovered} />
				</View>

				<View>
					<SectionHeading hint="what went well">
						Session highlights
					</SectionHeading>
					<Card>
						<View style={{ gap: 7 }}>
							{summary.highlights.map((item, index) => (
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

				<View style={{ flex: 1 }} />
				<PageFooter left="Finquo Junior" page="Page 1 / 2" />
			</Page>

			<SlotSummaryPageTwo nextLessonName={nextLessonName} summary={summary} />
		</Document>
	);
};
