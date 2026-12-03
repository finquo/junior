import { PdfImage } from "@/components/pdf/pdf-image/pdf-image";
import { PdfQRCode } from "@/components/pdf/qrcode/qrcode";
import { Text } from "@/components/pdf/text/text";
import {
	PdfcnThemeProvider,
	usePdfcnTheme,
} from "@/components/pdf/theme-provider";
import {
	Document,
	Page,
	pointToCssPixel,
	StyleSheet,
	View,
} from "@/lib/pdf-primitives";
import { resolveColor } from "@/lib/resolve-color";
import type { PdfcnTheme } from "@/types/pdf-themes";

import type { EventTicketData } from "./event-ticket.types";

// Sample data — replace with your own props or data source
const sampleData: EventTicketData = {
	accentColor: "#52525b",
	eventDate: "December 3, 2026",
	eventName: "Introduction to Investing",
	organizer: "Finquo",
	studentName: "Jane Doe",
	ticketNumber: "CERT-00001",
	ticketType: "Certificate of Completion",
};

// Standard event ticket, 7" x 3.5", expressed in PDF points (72 dpi)
const TICKET_SIZE = { height: 252, width: 504 };

// Takumi sizes pages from render options, not from <Page size>. The ticket page
// is therefore passed to getPDF, converted from points to CSS px (96 dpi).
export const TICKET_PAGE_OPTIONS = {
	viewport: {
		height: pointToCssPixel(TICKET_SIZE.height),
		width: pointToCssPixel(TICKET_SIZE.width),
	},
};

const STUB_WIDTH = 120;

const STRIPE_WIDTH = 8;

const NOTCH_RADIUS = 8;

const hexRgb = (color: string): [number, number, number] | null => {
	const hex = color.trim().replace(/^#/, "");

	if (/^[0-9a-f]{3}$/i.test(hex)) {
		return [
			Number.parseInt(hex[0] + hex[0], 16),
			Number.parseInt(hex[1] + hex[1], 16),
			Number.parseInt(hex[2] + hex[2], 16),
		];
	}

	if (/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(hex)) {
		return [
			Number.parseInt(hex.slice(0, 2), 16),
			Number.parseInt(hex.slice(2, 4), 16),
			Number.parseInt(hex.slice(4, 6), 16),
		];
	}

	return null;
};

const inkOnAccent = (accent: string, light: string, dark: string) => {
	const rgb = hexRgb(accent);

	if (!rgb) {
		return dark;
	}

	const [r, g, b] = rgb;
	const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

	return luminance > 0.55 ? dark : light;
};

const socialHandle = (url: string) => {
	const clean = url
		.replace(/^https?:\/\//i, "")
		.replace(/^www\./i, "")
		.replace(/\/$/, "");
	const parts = clean.split("/").filter(Boolean);
	const handle = parts.at(-1);

	if (parts.length > 1 && handle) {
		return handle.startsWith("@") ? handle : `@${handle}`;
	}

	return clean;
};

const EventTicketContent = ({ data }: { data: EventTicketData }) => {
	const theme = usePdfcnTheme();
	const paper = theme.colors.background;
	const ink = theme.colors.foreground;
	const quiet = theme.colors.mutedForeground;

	const accent = resolveColor(
		data.accentColor ?? theme.colors.primary,
		theme.colors,
	);
	const onAccent = inkOnAccent(accent, paper, ink);

	const styles = StyleSheet.create({
		admit: {
			color: onAccent,
			fontSize: 7,
			fontWeight: "bold",
			letterSpacing: 2,
			textTransform: "uppercase",
		},
		body: {
			flex: 1,
			justifyContent: "space-between",
			paddingBottom: 16,
			paddingLeft: 20,
			paddingRight: 18,
			paddingTop: 18,
		},
		brand: {
			alignItems: "center",
			flexDirection: "row",
			gap: 8,
			marginBottom: 14,
		},
		fact: {
			flexShrink: 1,
			minWidth: 0,
			paddingRight: 12,
		},
		facts: {
			flexDirection: "row",
		},
		footer: {
			alignItems: "center",
			flexDirection: "row",
			gap: 12,
			marginTop: 10,
		},
		label: {
			color: quiet,
			fontSize: 7,
			fontWeight: "bold",
			letterSpacing: 1.2,
			marginBottom: 3,
			textTransform: "uppercase",
		},
		logo: { borderRadius: 3, height: 14, width: 14 },
		notch: {
			backgroundColor: paper,
			borderRadius: NOTCH_RADIUS,
			height: NOTCH_RADIUS * 2,
			left: TICKET_SIZE.width - STUB_WIDTH - NOTCH_RADIUS,
			position: "absolute",
			width: NOTCH_RADIUS * 2,
		},
		organizer: {
			color: quiet,
			fontSize: 8,
			fontWeight: "bold",
			letterSpacing: 1.1,
			textTransform: "uppercase",
		},
		page: {
			backgroundColor: paper,
			boxSizing: "border-box",
			flexDirection: "row",
			height: TICKET_SIZE.height,
			overflow: "hidden",
			position: "relative",
			width: TICKET_SIZE.width,
		},
		pill: {
			backgroundColor: accent,
			borderRadius: 9,
			marginLeft: "auto",
			paddingHorizontal: 8,
			paddingVertical: 3,
		},
		pillText: {
			color: onAccent,
			fontSize: 7,
			fontWeight: "bold",
			letterSpacing: 1.2,
			textTransform: "uppercase",
		},
		qr: {
			backgroundColor: "#ffffff",
			borderRadius: 6,
			padding: 5,
		},
		recipient: {
			color: ink,
			fontSize: 14,
			fontWeight: "bold",
			marginBottom: 8,
		},
		serial: {
			color: onAccent,
			fontSize: 7,
			fontWeight: "bold",
			letterSpacing: 1.1,
			textTransform: "uppercase",
		},
		socialItem: {
			alignItems: "center",
			flexDirection: "row",
			gap: 4,
		},
		socialLabel: {
			color: quiet,
			fontSize: 6.5,
			fontWeight: "bold",
			letterSpacing: 0.4,
			textTransform: "uppercase",
		},
		socialList: {
			alignItems: "center",
			flexDirection: "row",
			flexWrap: "wrap",
			gap: 8,
		},
		socialValue: {
			color: quiet,
			fontSize: 6.5,
		},
		stripe: {
			backgroundColor: accent,
			width: STRIPE_WIDTH,
		},
		stub: {
			alignItems: "center",
			backgroundColor: accent,
			borderLeftColor: paper,
			borderLeftStyle: "dashed",
			borderLeftWidth: 1.5,
			justifyContent: "space-between",
			paddingBottom: 14,
			paddingHorizontal: 12,
			paddingTop: 16,
			width: STUB_WIDTH,
		},
		terms: {
			color: quiet,
			flex: 1,
			fontSize: 6.5,
			lineHeight: 1.4,
			paddingRight: 8,
		},
		title: {
			color: ink,
			fontSize: 26,
			fontWeight: "bold",
			letterSpacing: -0.6,
			lineHeight: 1.08,
			marginBottom: 8,
		},
		value: {
			color: ink,
			fontSize: 12,
			fontWeight: "bold",
		},
		venue: {
			color: quiet,
			fontSize: 10,
			lineHeight: 1.4,
		},
	});

	return (
		<Document title={`${data.eventName} completion certificate`}>
			<Page size={TICKET_SIZE} style={styles.page}>
				<View style={styles.stripe} />

				<View style={styles.body}>
					<View>
						<View style={styles.brand}>
							{data.logoUrl && (
								<PdfImage
									fit="contain"
									src={data.logoUrl}
									style={styles.logo}
								/>
							)}
							<Text noMargin style={styles.organizer}>
								{data.organizer ?? "Certificate of Completion"}
							</Text>
							<View style={styles.pill}>
								<Text noMargin style={styles.pillText}>
									{data.ticketType}
								</Text>
							</View>
						</View>
						<Text noMargin style={styles.title}>
							{data.eventName}
						</Text>
						<Text noMargin style={styles.venue}>
							Awarded to
						</Text>
						<Text noMargin style={styles.recipient}>
							{data.studentName}
						</Text>
						{data.venue && (
							<Text noMargin style={styles.venue}>
								{data.venue}
							</Text>
						)}
						{data.address && (
							<Text noMargin style={styles.venue}>
								{data.address}
							</Text>
						)}
					</View>

					<View>
						<View style={styles.facts}>
							<View style={styles.fact}>
								<Text noMargin style={styles.label}>
									Completed
								</Text>
								<Text noMargin style={styles.value}>
									{data.eventDate}
								</Text>
							</View>
						</View>
						{(data.terms ||
							(data.socialLinks && data.socialLinks.length > 0)) && (
							<View style={styles.footer}>
								{data.terms && (
									<Text noMargin style={styles.terms}>
										{data.terms}
									</Text>
								)}
								{data.socialLinks && data.socialLinks.length > 0 && (
									<View style={styles.socialList}>
										{data.socialLinks.map((link) => (
											<View
												key={`${link.platform}-${link.url}`}
												style={styles.socialItem}
											>
												<Text noMargin style={styles.socialLabel}>
													{link.platform}
												</Text>
												<Text noMargin style={styles.socialValue}>
													{socialHandle(link.url)}
												</Text>
											</View>
										))}
									</View>
								)}
							</View>
						)}
					</View>
				</View>

				<View style={styles.stub}>
					<Text noMargin style={styles.admit}>
						Completed
					</Text>
					<View style={styles.qr}>
						{data.qrCodeUrl ? (
							<PdfImage
								fit="contain"
								height={68}
								src={data.qrCodeUrl}
								width={68}
							/>
						) : (
							<PdfQRCode
								backgroundColor="#ffffff"
								color="#000000"
								size={68}
								value={data.ticketNumber}
							/>
						)}
					</View>
				</View>

				<View style={[styles.notch, { top: -NOTCH_RADIUS }]} />
				<View style={[styles.notch, { bottom: -NOTCH_RADIUS }]} />
			</Page>
		</Document>
	);
};

export const EventTicketDocument = ({
	theme,
	data = sampleData,
}: {
	theme?: PdfcnTheme;
	data?: EventTicketData;
}) => (
	<PdfcnThemeProvider theme={theme}>
		<EventTicketContent data={data} />
	</PdfcnThemeProvider>
);
