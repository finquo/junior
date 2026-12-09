import type { ReactNode } from "react";
import type { Style } from "@/lib/pdf-primitives";
import { Text, View } from "@/lib/pdf-primitives";

// Hex values of the neo tokens in design/components/globals.css (oklch there, hex here for the PDF renderer).
export const NEO = {
	amber: "#FDAE27",
	amberLight: "#FEEBC8",
	background: "#DDEFFD",
	ink: "#000000",
	main: "#3B68FC",
	orange: "#F8721F",
	teal: "#09B1BB",
	violet: "#714ADE",
	violetLight: "#E4DCF8",
	white: "#FFFFFF",
};

// Text colour that stays readable on each fill.
export const onColor = (fill: string) =>
	fill === NEO.main || fill === NEO.violet ? NEO.white : NEO.ink;

export const ACCENTS = [NEO.main, NEO.amber, NEO.teal, NEO.orange, NEO.violet];

export const tint = (color: string) => `${color}33`;

export const NeoCard = ({
	children,
	color = NEO.white,
	style,
}: {
	children?: ReactNode;
	color?: string;
	style?: Style;
}) => (
	<View
		style={[
			{
				backgroundColor: color,
				borderColor: NEO.ink,
				borderRadius: 9,
				borderWidth: 1.5,
				boxShadow: "-2px 4px 0 0 #000000",
				padding: 10,
			},
			style ?? {},
		]}
	>
		{children}
	</View>
);

export const SectionTitle = ({ children }: { children: string }) => (
	<Text
		style={{
			color: NEO.ink,
			fontSize: 14,
			fontWeight: 600,
			letterSpacing: 0.4,
			marginBottom: 8,
			marginTop: 8,
		}}
	>
		{children}
	</Text>
);

export const Label = ({
	children,
	color = NEO.ink,
}: {
	children: string;
	color?: string;
}) => (
	<Text
		style={{
			color,
			fontSize: 6.5,
			fontWeight: 700,
			letterSpacing: 0.6,
			marginBottom: 3,
			textTransform: "uppercase",
		}}
	>
		{children}
	</Text>
);

export const Badge = ({
	children,
	color,
}: {
	children: string;
	color: string;
}) => (
	<View
		style={{
			alignItems: "center",
			backgroundColor: color,
			borderColor: NEO.ink,
			borderRadius: 999,
			borderWidth: 1.5,
			height: 15,
			justifyContent: "center",
			width: 15,
		}}
	>
		<Text style={{ color: onColor(color), fontSize: 7, fontWeight: 700 }}>
			{children}
		</Text>
	</View>
);
