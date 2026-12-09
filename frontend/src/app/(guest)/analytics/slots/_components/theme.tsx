import type { ReactNode } from "react";
import type { Style } from "@/lib/pdf-primitives";
import { Image, Text, View } from "@/lib/pdf-primitives";
import { Path, Svg } from "@/lib/pdf-svg";

export const SLOT_REPORT_LOGO_SRC = "/logo-with-text.png";

// Loaded by the route (getPDF only ships Inter); Inter stays the body font.
export const SLOT_REPORT_FONT_FAMILIES = [
	"Inter",
	"Newsreader",
	"JetBrains Mono",
];

// Real weights are requested so bold text is not synthesised (which renders hollow).
export const SLOT_REPORT_FONTS = [
	{ name: "Inter", weight: [400, 500, 600, 700] },
	{ name: "Newsreader", weight: [400, 500] },
	{ name: "JetBrains Mono", weight: [400, 500, 700] },
];

export const FONT = { mono: "'JetBrains Mono'", serif: "Newsreader" };

// A4 in points. Pages stay flow-paginated (no viewport option, which would clip to one page).
export const PAGE_SIZE = { height: 841.89, width: 595.28 };

export const THEME = {
	accent: "#09B1BB",
	accentLight: "#E6F6F7",
	amber: "#F5A623",
	background: "#FFFFFF",
	ink: "#101417",
	line: "#E5E3DD",
	muted: "#8A8F98",
	orange: "#F8721F",
	surface: "#F9F8F5",
	violet: "#5B4BDB",
	white: "#FFFFFF",
};

export const ACCENTS = [THEME.accent, THEME.amber, THEME.violet, THEME.orange];

export const pageStyle = {
	backgroundColor: THEME.background,
	boxSizing: "border-box",
	gap: 14,
	height: PAGE_SIZE.height,
	margin: 0,
	paddingBottom: 24,
	paddingLeft: 36,
	paddingRight: 36,
	paddingTop: 26,
	width: PAGE_SIZE.width,
};

export const body = {
	color: THEME.ink,
	flex: 1,
	fontSize: 8.5,
	lineHeight: 1.45,
};

export const Label = ({
	children,
	color = THEME.muted,
}: {
	children: string;
	color?: string;
}) => (
	<Text
		style={{
			color,
			fontFamily: FONT.mono,
			fontSize: 6,
			letterSpacing: 1,
			marginBottom: 3,
			textTransform: "uppercase",
		}}
	>
		{children}
	</Text>
);

export const Card = ({
	children,
	style,
}: {
	children?: ReactNode;
	style?: Style;
}) => (
	<View
		style={[
			{
				backgroundColor: THEME.surface,
				borderColor: THEME.line,
				borderRadius: 8,
				borderWidth: 0.75,
				padding: 12,
			},
			style ?? {},
		]}
	>
		{children}
	</View>
);

export const Rule = () => (
	<View style={{ backgroundColor: THEME.line, flex: 1, height: 0.75 }} />
);

export const SectionHeading = ({
	children,
	hint,
}: {
	children: string;
	hint?: string;
}) => (
	<View
		style={{
			alignItems: "center",
			flexDirection: "row",
			gap: 8,
			marginBottom: 8,
		}}
	>
		<Text
			style={{
				color: THEME.ink,
				fontFamily: FONT.mono,
				fontSize: 6.5,
				fontWeight: 500,
				letterSpacing: 1.4,
				textTransform: "uppercase",
			}}
		>
			{children}
		</Text>
		<Rule />
		<Text style={{ color: THEME.muted, fontSize: 6.5 }}>{hint ?? ""}</Text>
	</View>
);

// Logo is 1268 x 501, so a 28pt height keeps its ratio at ~71pt wide.
export const PageHeader = ({ right }: { right: string }) => (
	<View style={{ gap: 8 }}>
		<View style={{ alignItems: "center", flexDirection: "row" }}>
			<Image src={SLOT_REPORT_LOGO_SRC} style={{ height: 28, width: 71 }} />
			<Text
				style={{
					color: THEME.muted,
					flex: 1,
					fontFamily: FONT.mono,
					fontSize: 6,
					letterSpacing: 1.2,
					textAlign: "right",
					textTransform: "uppercase",
				}}
			>
				{right}
			</Text>
		</View>
		<View style={{ backgroundColor: THEME.ink, height: 1 }} />
	</View>
);

const footerText = {
	color: THEME.muted,
	fontFamily: FONT.mono,
	fontSize: 5.5,
	letterSpacing: 1,
	textTransform: "uppercase",
} as const;

export const PageFooter = ({ left, page }: { left: string; page: string }) => (
	<View
		style={{
			alignItems: "center",
			flexDirection: "row",
			justifyContent: "space-between",
		}}
	>
		<Text style={footerText}>{left}</Text>
		<Text style={footerText}>{page}</Text>
	</View>
);

// Small circles are drawn as vector paths: tiny rounded Views rasterise with notches.
export const Dot = ({
	color,
	size = 4,
	style,
}: {
	color: string;
	size?: number;
	style?: Style;
}) => {
	const r = size / 2;
	return (
		<View style={[{ flexShrink: 0, height: size, width: size }, style ?? {}]}>
			<Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
				<Path
					d={`M0 ${r} A${r} ${r} 0 1 0 ${size} ${r} A${r} ${r} 0 1 0 0 ${r} Z`}
					fill={color}
				/>
			</Svg>
		</View>
	);
};

const BOX =
	"M3 .5H9A2.5 2.5 0 0 1 11.5 3V9A2.5 2.5 0 0 1 9 11.5H3A2.5 2.5 0 0 1 .5 9V3A2.5 2.5 0 0 1 3 .5Z";

export const CheckBox = ({ checked }: { checked: boolean }) => (
	<View style={{ flexShrink: 0, height: 12, width: 12 }}>
		<Svg width={12} height={12} viewBox="0 0 12 12">
			<Path
				d={BOX}
				fill={checked ? THEME.accent : THEME.white}
				stroke={checked ? THEME.accent : THEME.line}
				strokeWidth={1}
			/>
			{checked ? (
				<Path
					d="M3.2 6.2 5.2 8.2 8.8 3.9"
					fill="none"
					stroke={THEME.white}
					strokeWidth={1.4}
				/>
			) : null}
		</Svg>
	</View>
);
