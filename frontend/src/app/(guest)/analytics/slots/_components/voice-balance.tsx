import { formatMinutesSeconds } from "utils";
import { PdfGraph } from "@/components/pdf/graph/graph";
import { Text, View } from "@/lib/pdf-primitives";
import { Path, Svg } from "@/lib/pdf-svg";
import { Card, Dot, FONT, Label, THEME } from "./theme";

const SIZE = 76;
const RADIUS = 30;
const CENTER = SIZE / 2;
const STROKE = 11;

// Arc from the top, clockwise, for `percent` of the circle.
const arcPath = (percent: number) => {
	const angle = (Math.min(percent, 99.99) / 100) * Math.PI * 2;
	const x = CENTER + RADIUS * Math.sin(angle);
	const y = CENTER - RADIUS * Math.cos(angle);
	const large = angle > Math.PI ? 1 : 0;
	return `M${CENTER} ${CENTER - RADIUS} A${RADIUS} ${RADIUS} 0 ${large} 1 ${x} ${y}`;
};

const Legend = ({
	color,
	delta,
	name,
	percent,
	time,
}: {
	color: string;
	delta?: string;
	name: string;
	percent: number;
	time: string;
}) => (
	<View style={{ gap: 2 }}>
		<View style={{ alignItems: "center", flexDirection: "row", gap: 4 }}>
			<Dot color={color} size={5} />
			<Label>{name}</Label>
		</View>
		<View style={{ alignItems: "center", flexDirection: "row", gap: 5 }}>
			<Text style={{ fontSize: 11, fontWeight: 500 }}>{`${percent}%`}</Text>
			<Text
				style={{ color: THEME.muted, fontFamily: FONT.mono, fontSize: 6.5 }}
			>
				{time}
			</Text>
			{delta ? (
				<View
					style={{
						backgroundColor: THEME.accentLight,
						borderRadius: 999,
						paddingBottom: 1.5,
						paddingLeft: 5,
						paddingRight: 5,
						paddingTop: 1.5,
					}}
				>
					<Text
						style={{
							color: THEME.accent,
							fontFamily: FONT.mono,
							fontSize: 5.5,
						}}
					>
						{delta}
					</Text>
				</View>
			) : null}
		</View>
	</View>
);

export const VoiceBalance = ({
	delta,
	durationSeconds,
	history,
	studentName,
	studentPercent,
	teacherName,
	teacherPercent,
}: {
	delta?: string;
	durationSeconds: number;
	history: { label: string; value: number }[];
	studentName: string;
	studentPercent: number;
	teacherName: string;
	teacherPercent: number;
}) => {
	const hasTrend = history.length > 1;
	return (
		<View style={{ flexDirection: "row", gap: 10 }}>
			<Card style={{ flex: 1 }}>
				<Label>This session</Label>
				<View
					style={{
						alignItems: "center",
						flexDirection: "row",
						gap: 14,
						marginTop: 4,
					}}
				>
					<View style={{ height: SIZE, width: SIZE }}>
						<Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
							<Path
								d={arcPath(99.99)}
								stroke="#E5E3DD"
								strokeWidth={STROKE}
								fill="none"
							/>
							<Path
								d={arcPath(studentPercent)}
								stroke={THEME.accent}
								strokeWidth={STROKE}
								fill="none"
							/>
						</Svg>
						<View
							style={{
								alignItems: "center",
								height: SIZE,
								justifyContent: "center",
								position: "absolute",
								width: SIZE,
							}}
						>
							<Text style={{ fontSize: 12, fontWeight: 500 }}>
								{`${studentPercent}%`}
							</Text>
						</View>
					</View>
					<View style={{ gap: 8 }}>
						<Legend
							color={THEME.accent}
							delta={delta}
							name={studentName}
							percent={studentPercent}
							time={formatMinutesSeconds(
								(durationSeconds * studentPercent) / 100,
							)}
						/>
						<Legend
							color="#D9D6CE"
							name={teacherName}
							percent={teacherPercent}
							time={formatMinutesSeconds(
								(durationSeconds * teacherPercent) / 100,
							)}
						/>
					</View>
				</View>
			</Card>
			{hasTrend ? (
				<Card style={{ flex: 1 }}>
					<Label>{`${studentName}'s share · last ${history.length} sessions (%)`}</Label>
					<PdfGraph
						variant="line"
						data={history}
						showValues
						legend="none"
						yTicks={3}
						width={225}
						height={90}
						containerPadding={0}
						wrapperPadding={0}
						colors={[THEME.accent]}
						style={{ marginBottom: 0 }}
					/>
				</Card>
			) : null}
		</View>
	);
};
