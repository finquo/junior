import type { MeetingSummary } from "backend/config";
import { Page, Text, View } from "@/lib/pdf-primitives";
import {
	ACCENTS,
	body,
	Card,
	CheckBox,
	Dot,
	FONT,
	PAGE_SIZE,
	PageFooter,
	pageStyle,
	Rule,
	SectionHeading,
	THEME,
} from "./theme";

type Summary = Pick<
	MeetingSummary,
	"buzzwords" | "learningOutcomes" | "activitiesDone" | "homework"
>;

const CLOUD_COLORS = [
	THEME.ink,
	THEME.accent,
	THEME.violet,
	THEME.orange,
	THEME.amber,
	THEME.muted,
];

const mono = {
	fontFamily: FONT.mono,
	fontSize: 6,
	letterSpacing: 0.8,
	textTransform: "uppercase",
} as const;

const pad = (index: number) => String(index + 1).padStart(2, "0");

const ActivityRow = ({
	checked,
	color,
	index,
	text,
}: {
	checked: boolean;
	color: string;
	index: number;
	text: string;
}) => (
	<View
		style={{
			alignItems: "center",
			backgroundColor: checked ? THEME.white : `${color}1A`,
			borderColor: checked ? THEME.line : "transparent",
			borderLeftColor: color,
			borderLeftWidth: 2,
			borderRadius: 4,
			borderWidth: checked ? 0.75 : 0,
			flexDirection: "row",
			gap: 8,
			padding: 7,
		}}
	>
		<View
			style={{
				alignItems: "center",
				backgroundColor: `${color}26`,
				borderRadius: 3,
				paddingBottom: 2,
				paddingLeft: 4,
				paddingRight: 4,
				paddingTop: 2,
			}}
		>
			<Text style={{ color, fontFamily: FONT.mono, fontSize: 5.5 }}>
				{pad(index)}
			</Text>
		</View>
		<Text style={{ color: THEME.ink, flex: 1, fontSize: 7.5 }}>{text}</Text>
		<CheckBox checked={checked} />
	</View>
);

const ActivityCard = ({
	checked,
	color,
	count,
	items,
	title,
}: {
	checked: boolean;
	color: string;
	count: string;
	items: string[];
	title: string;
}) => (
	<Card style={{ flex: 1, padding: 0 }}>
		<View
			style={{
				alignItems: "center",
				flexDirection: "row",
				gap: 5,
				padding: 9,
			}}
		>
			<Dot color={color} size={4} />
			<Text style={{ ...mono, color: THEME.ink, flex: 1, fontWeight: 500 }}>
				{title}
			</Text>
			<Text style={{ ...mono, color: THEME.muted }}>{count}</Text>
		</View>
		<Rule />
		<View style={{ gap: 5, padding: 9 }}>
			{items.map((item, index) => (
				<ActivityRow
					key={index as number}
					checked={checked}
					color={ACCENTS[index % ACCENTS.length]}
					index={index}
					text={item}
				/>
			))}
		</View>
	</Card>
);

export const SlotSummaryPageTwo = ({
	footer = "Auto-generated from session recording · reviewed by mentor before sending",
	nextLessonName,
	summary,
}: {
	footer?: string;
	nextLessonName: string;
	summary: Summary;
}) => (
	<Page size={PAGE_SIZE} style={[pageStyle, { breakBefore: "page" }]}>
		<View>
			<SectionHeading hint="most used">Words from the session</SectionHeading>
			<Card style={{ padding: 18 }}>
				<View
					style={{
						alignItems: "center",
						flexDirection: "row",
						flexWrap: "wrap",
						gap: 6,
						justifyContent: "center",
					}}
				>
					{summary.buzzwords.map((item, index) => (
						<Text
							key={index as number}
							style={{
								color: CLOUD_COLORS[index % CLOUD_COLORS.length],
								fontSize: 7 + item.weight * 1.6,
								fontWeight: item.weight >= 8 ? 700 : 600,
								paddingLeft: 4,
								paddingRight: 4,
							}}
						>
							{item.word}
						</Text>
					))}
				</View>
			</Card>
		</View>

		<View>
			<SectionHeading>Learning outcomes</SectionHeading>
			<View style={{ gap: 4 }}>
				{summary.learningOutcomes.map((item, index) => (
					<View key={index as number} style={{ gap: 4 }}>
						<View
							style={{ alignItems: "flex-start", flexDirection: "row", gap: 8 }}
						>
							<Text
								style={{
									...mono,
									color: THEME.accent,
									marginTop: 1.5,
									width: 12,
								}}
							>
								{pad(index)}
							</Text>
							<Text style={body}>{item}</Text>
						</View>
						<Rule />
					</View>
				))}
			</View>
		</View>

		<View>
			<SectionHeading>Activities</SectionHeading>
			<View style={{ alignItems: "flex-start", flexDirection: "row", gap: 10 }}>
				<ActivityCard
					checked
					color={THEME.accent}
					count={`${summary.activitiesDone.length}/${summary.activitiesDone.length}`}
					items={summary.activitiesDone}
					title="In session · done"
				/>
				<ActivityCard
					checked={false}
					color={THEME.amber}
					count={`0/${summary.homework.length}`}
					items={summary.homework}
					title="Take home · to do"
				/>
			</View>
		</View>

		<View style={{ flex: 1 }} />

		<View
			style={{
				backgroundColor: THEME.ink,
				borderColor: THEME.ink,
				borderRadius: 8,
				borderWidth: 0.75,
				gap: 4,
				padding: 16,
			}}
		>
			<Text style={{ ...mono, color: THEME.amber }}>Next session</Text>
			<Text
				style={{ color: THEME.white, fontFamily: FONT.serif, fontSize: 16 }}
			>
				{nextLessonName}
			</Text>
		</View>

		<PageFooter
			left={footer}
			page="Page 2 / 2"
		/>
	</Page>
);
