import { Text, View } from "@/lib/pdf-primitives";
import { ACCENTS, Dot, FONT, THEME } from "./theme";

// Card inner width is ~(595 - 72 - 24) = 499pt; the root pill takes ~74pt.
const TRACK_WIDTH = 410;
const LANE_HEIGHT = 46;
const DOT = 6;

const Pill = ({ color, text }: { color: string; text: string }) => (
	<View
		style={{
			alignItems: "center",
			backgroundColor: THEME.white,
			borderColor: THEME.line,
			borderRadius: 8,
			borderWidth: 0.75,
			flexDirection: "row",
			gap: 4,
			paddingBottom: 4,
			paddingLeft: 6,
			paddingRight: 6,
			paddingTop: 4,
			width: 76,
		}}
	>
		<Dot color={color} size={4} />
		<Text style={{ color: THEME.ink, flex: 1, fontSize: 6.5, lineHeight: 1.3 }}>
			{text}
		</Text>
	</View>
);

const Stem = () => (
	<View style={{ backgroundColor: THEME.line, height: 10, width: 0.75 }} />
);

export const TopicsTimeline = ({
	root,
	topics,
}: {
	root: string;
	topics: string[];
}) => {
	const columnWidth = TRACK_WIDTH / Math.max(topics.length, 1);

	return (
		<View
			style={{
				alignItems: "center",
				backgroundColor: THEME.white,
				borderColor: THEME.line,
				borderRadius: 8,
				borderWidth: 0.75,
				flexDirection: "row",
				gap: 6,
				paddingBottom: 12,
				paddingLeft: 12,
				paddingRight: 12,
				paddingTop: 12,
			}}
		>
			<View
				style={{
					backgroundColor: THEME.ink,
					borderColor: THEME.ink,
					borderRadius: 14,
					borderWidth: 0.75,
					flexShrink: 0,
					paddingBottom: 8,
					paddingLeft: 10,
					paddingRight: 10,
					paddingTop: 8,
					width: 84,
				}}
			>
				<Text
					style={{
						color: THEME.white,
						fontFamily: FONT.serif,
						fontSize: 9,
						lineHeight: 1.25,
					}}
				>
					{root}
				</Text>
			</View>

			<View style={{ flex: 1, flexDirection: "row", position: "relative" }}>
				<View
					style={{
						backgroundColor: "#D9D6CE",
						height: 1,
						left: 0,
						position: "absolute",
						right: 0,
						top: LANE_HEIGHT + DOT / 2,
					}}
				/>
				{topics.map((topic, index) => {
					const color = ACCENTS[index % ACCENTS.length];
					const above = index % 2 === 0;
					return (
						<View
							key={index as number}
							style={{ alignItems: "center", width: columnWidth }}
						>
							<View
								style={{
									alignItems: "center",
									height: LANE_HEIGHT,
									justifyContent: "flex-end",
								}}
							>
								{above ? <Pill color={color} text={topic} /> : null}
								{above ? <Stem /> : null}
							</View>
							<View
								style={{
									alignItems: "center",
									height: DOT + 2,
									justifyContent: "center",
									width: columnWidth,
								}}
							>
								<Dot color={color} size={DOT} />
							</View>
							<View style={{ alignItems: "center", height: LANE_HEIGHT }}>
								{above ? null : <Stem />}
								{above ? null : <Pill color={color} text={topic} />}
							</View>
						</View>
					);
				})}
			</View>
		</View>
	);
};
