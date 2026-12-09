import type { InferRouterOutputs } from "@orpc/server";
import type { analyticsRouter } from "backend/api";
import { Document, Image, Page, Text, View } from "@/lib/pdf-primitives";
import { Path, Svg } from "@/lib/pdf-svg";
import {
	ACCENTS,
	Badge,
	Label,
	NEO,
	NeoCard,
	onColor,
	SectionTitle,
	tint,
} from "./neo";

type SlotReportData = InferRouterOutputs<typeof analyticsRouter>["slotReport"];

export const SLOT_REPORT_LOGO_SRC = "/logo-with-text.png";

// A4 in points. Pages stay flow-paginated (no viewport option, which would clip to one page).
const PAGE_SIZE = { height: 841.89, width: 595.28 };

const NOT_PROVIDED = "Not provided";

const CLOUD_COLORS = [NEO.main, NEO.violet, NEO.teal, NEO.orange];

const formatDate = (value: Date | string) =>
	new Date(value).toLocaleDateString("en-IN", {
		day: "numeric",
		month: "short",
		year: "numeric",
	});

const formatTime = (value: Date | string) =>
	new Date(value).toLocaleTimeString("en-IN", {
		hour: "numeric",
		minute: "2-digit",
	});

const pageStyle = {
	backgroundColor: NEO.background,
	boxSizing: "border-box",
	gap: 11,
	height: PAGE_SIZE.height,
	margin: 0,
	paddingBottom: 22,
	paddingLeft: 32,
	paddingRight: 32,
	paddingTop: 22,
	width: PAGE_SIZE.width,
};

const body = { color: NEO.ink, flex: 1, fontSize: 8, lineHeight: 1.4 };

const bodyLarge = { ...body, fontSize: 9 };

const row = { alignItems: "flex-start", flexDirection: "row", gap: 7 } as const;

const Footer = () => (
	<Text
		style={{
			color: NEO.ink,
			fontSize: 7,
			fontWeight: 600,
			letterSpacing: 0.6,
			textAlign: "center",
			textTransform: "uppercase",
		}}
	>
		finquo.ai · Finquo Junior
	</Text>
);

export const SlotSummaryReport = ({ data }: { data: SlotReportData }) => {
	const { summary, slot, program, nextLesson, history } = data;

	const studentName = slot.student?.user?.name ?? NOT_PROVIDED;
	const teacherName = slot.teacher?.user?.name ?? NOT_PROVIDED;
	const lessonName = slot.lesson?.name ?? NOT_PROVIDED;
	const programName = program?.name ?? NOT_PROVIDED;
	const nextLessonName =
		nextLesson?.name ?? "No lessons, program has been completed";

	const startMs = new Date(slot.startTime).getTime();
	const endMs = new Date(slot.endTime ?? slot.expectedEndTime).getTime();
	const durationText = `${Math.round((endMs - startMs) / 60000)} min`;

	const teacherPercent = summary.voiceBalance.teacherPercentage;
	const studentPercent = summary.voiceBalance.studentPercentage;

	const historyData = history.map((item) => ({
		label: formatDate(item.startTime),
		value: item.studentPercentage,
	}));

	const facts = [
		{ color: NEO.white, label: "Date", value: formatDate(slot.startTime) },
		{ color: NEO.white, label: "Time", value: formatTime(slot.startTime) },
		{ color: NEO.white, label: "Duration", value: durationText },
		{ color: NEO.white, label: "Teacher", value: teacherName },
	];

	return (
		<Document title={summary.title} style={{ margin: 0, padding: 0 }}>
			<Page size={PAGE_SIZE} style={pageStyle}>
				{/* Logo is 1268 x 501, so a 30pt height keeps its ratio at ~76pt wide. */}
				<View style={{ alignItems: "center", flexDirection: "row" }}>
					<Image src={SLOT_REPORT_LOGO_SRC} style={{ height: 30, width: 76 }} />
					<View style={{ alignItems: "flex-end", flex: 1 }}>
						<Label>Session summary</Label>
						<Text style={{ fontSize: 9, fontWeight: 600 }}>
							{summary.title}
						</Text>
					</View>
				</View>

				<NeoCard color={NEO.main} style={{ padding: 14 }}>
					<Label color={NEO.white}>Student</Label>
					<Text style={{ color: NEO.white, fontSize: 22, fontWeight: 500 }}>
						{studentName}
					</Text>
					<View style={{ flexDirection: "row", gap: 16, marginTop: 7 }}>
						<View style={{ flex: 1 }}>
							<Label color={NEO.white}>Program</Label>
							<Text style={{ color: NEO.white, fontSize: 10, fontWeight: 600 }}>
								{programName}
							</Text>
						</View>
						<View style={{ flex: 1 }}>
							<Label color={NEO.white}>Lesson</Label>
							<Text style={{ color: NEO.white, fontSize: 10, fontWeight: 600 }}>
								{lessonName}
							</Text>
						</View>
					</View>
				</NeoCard>

				<View style={{ flexDirection: "row", gap: 10 }}>
					{facts.map((fact) => (
						<NeoCard
							key={fact.label}
							color={fact.color}
							style={{ flex: 1, padding: 8 }}
						>
							<Label color={onColor(fact.color)}>{fact.label}</Label>
							<Text
								style={{
									color: onColor(fact.color),
									fontSize: 10,
									fontWeight: 600,
								}}
							>
								{fact.value}
							</Text>
						</NeoCard>
					))}
				</View>

				<View>
					<SectionTitle>Voice balance</SectionTitle>
					<NeoCard>
						<View
							style={{
								borderColor: NEO.ink,
								borderRadius: 8,
								borderWidth: 1.5,
								flexDirection: "row",
								height: 24,
								overflow: "hidden",
							}}
						>
							<View
								style={{
									alignItems: "center",
									backgroundColor: NEO.main,
									justifyContent: "center",
									width: `${teacherPercent}%`,
								}}
							>
								<Text
									style={{ color: NEO.white, fontSize: 8, fontWeight: 600 }}
								>
									{`Teacher ${teacherPercent}%`}
								</Text>
							</View>
							<View
								style={{
									alignItems: "center",
									backgroundColor: NEO.amber,
									borderColor: NEO.ink,
									borderLeftWidth: 1.5,
									flex: 1,
									justifyContent: "center",
								}}
							>
								<Text style={{ color: NEO.ink, fontSize: 8, fontWeight: 600 }}>
									{`Student ${studentPercent}%`}
								</Text>
							</View>
						</View>
						{historyData.length > 0 ? (
							<View style={{ marginTop: 10 }}>
								<Label>Student share, recent sessions</Label>
								<View style={{ gap: 5 }}>
									{historyData.map((item) => (
										<View
											key={item.label}
											style={{
												alignItems: "center",
												flexDirection: "row",
												gap: 8,
											}}
										>
											<Text
												style={{ fontSize: 7.5, fontWeight: 500, width: 52 }}
											>
												{item.label}
											</Text>
											<View
												style={{
													backgroundColor: NEO.white,
													borderColor: NEO.ink,
													borderRadius: 6,
													borderWidth: 1.5,
													flex: 1,
													height: 12,
													overflow: "hidden",
												}}
											>
												<View
													style={{
														backgroundColor: NEO.main,
														borderColor: NEO.ink,
														borderRightWidth: 1.5,
														height: "100%",
														width: `${item.value}%`,
													}}
												/>
											</View>
											<Text style={{ fontSize: 8, fontWeight: 600, width: 24 }}>
												{`${item.value}%`}
											</Text>
										</View>
									))}
								</View>
							</View>
						) : null}
					</NeoCard>
				</View>

				<View>
					<SectionTitle>Participation</SectionTitle>
					<View style={{ flexDirection: "row", gap: 10 }}>
						<NeoCard style={{ flex: 1 }}>
							<Label>Questions asked by teacher</Label>
							<Text style={{ fontSize: 24, fontWeight: 500 }}>
								{String(summary.participation.teacherQuestionCount)}
							</Text>
						</NeoCard>
						<NeoCard style={{ flex: 1 }}>
							<Label>Meaningful answers by student</Label>
							<Text style={{ fontSize: 24, fontWeight: 500 }}>
								{String(summary.participation.studentMeaningfulAnswerCount)}
							</Text>
						</NeoCard>
					</View>
				</View>

				<View>
					<SectionTitle>Topics covered</SectionTitle>
					<NeoCard>
						<View style={{ flexDirection: "row", flexWrap: "wrap", gap: 5 }}>
							{summary.topicsCovered.map((topic, index) => (
								<View
									key={index as number}
									style={{
										backgroundColor: tint(ACCENTS[index % ACCENTS.length]),
										borderColor: NEO.ink,
										borderRadius: 6,
										borderWidth: 1,
										paddingBottom: 3,
										paddingLeft: 7,
										paddingRight: 7,
										paddingTop: 3,
									}}
								>
									<Text style={{ fontSize: 8, fontWeight: 500 }}>{topic}</Text>
								</View>
							))}
						</View>
					</NeoCard>
				</View>

				<NeoCard color={NEO.main} style={{ padding: 16 }}>
					<Label color={NEO.white}>Next session</Label>
					<Text style={{ color: NEO.white, fontSize: 11, fontWeight: 600 }}>
						{nextLessonName}
					</Text>
				</NeoCard>

				<Footer />
			</Page>

			<Page size={PAGE_SIZE} style={[pageStyle, { breakBefore: "page" }]}>
				<View>
					<SectionTitle>Session highlights</SectionTitle>
					<NeoCard>
						<View style={{ gap: 6 }}>
							{summary.highlights.map((item, index) => (
								<View key={index as number} style={row}>
									<Badge color={NEO.main}>{String(index + 1)}</Badge>
									<Text style={body}>{item}</Text>
								</View>
							))}
						</View>
					</NeoCard>
				</View>

				<View>
					<SectionTitle>Words from the session</SectionTitle>
					<NeoCard>
						<View
							style={{
								alignItems: "center",
								flexDirection: "row",
								flexWrap: "wrap",
								gap: 8,
								justifyContent: "center",
								paddingBottom: 6,
								paddingLeft: 10,
								paddingRight: 10,
								paddingTop: 6,
							}}
						>
							{summary.buzzwords.map((item, index) => (
								<Text
									key={index as number}
									style={{
										color: CLOUD_COLORS[index % CLOUD_COLORS.length],
										fontSize: (8 + item.weight * 1.6) * 0.9,
										fontWeight: 600,
										paddingLeft: 4,
										paddingRight: 4,
									}}
								>
									{item.word}
								</Text>
							))}
						</View>
					</NeoCard>
				</View>

				<View>
					<SectionTitle>Learning outcomes</SectionTitle>
					<NeoCard>
						<View style={{ gap: 6 }}>
							{summary.learningOutcomes.map((item, index) => (
								<View key={index as number} style={row}>
									<View
										style={{
											alignItems: "center",
											backgroundColor: NEO.main,
											borderColor: NEO.ink,
											borderRadius: 999,
											borderWidth: 1.5,
											height: 15,
											justifyContent: "center",
											width: 15,
										}}
									>
										<Svg width={10} height={10} viewBox="0 0 24 24">
											<Path
												d="M20 6 9 17l-5-5"
												stroke={NEO.white}
												strokeWidth={3}
												fill="none"
											/>
										</Svg>
									</View>
									<Text style={bodyLarge}>{item}</Text>
								</View>
							))}
						</View>
					</NeoCard>
				</View>

				<View>
					<SectionTitle>Activities</SectionTitle>
					<View style={{ flexDirection: "row", gap: 10 }}>
						<NeoCard style={{ flex: 1 }}>
							<Label>Done in session</Label>
							<View style={{ gap: 6 }}>
								{summary.activitiesDone.map((item, index) => (
									<View key={index as number} style={row}>
										<Badge color={NEO.main}>{String(index + 1)}</Badge>
										<Text style={bodyLarge}>{item}</Text>
									</View>
								))}
							</View>
						</NeoCard>
						<NeoCard style={{ flex: 1 }}>
							<Label>Homework / to-do</Label>
							<View style={{ gap: 6 }}>
								{summary.homework.map((item, index) => (
									<View key={index as number} style={row}>
										<View
											style={{
												backgroundColor: NEO.white,
												borderColor: NEO.main,
												borderRadius: 4,
												borderWidth: 1.5,
												height: 13,
												marginTop: 1,
												width: 13,
											}}
										/>
										<Text style={bodyLarge}>{item}</Text>
									</View>
								))}
							</View>
						</NeoCard>
					</View>
				</View>

				<Footer />
			</Page>
		</Document>
	);
};
