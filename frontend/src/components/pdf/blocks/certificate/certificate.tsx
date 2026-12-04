import {
	Document,
	Image,
	Page,
	pointToCssPixel,
	StyleSheet,
	Text,
} from "@/lib/pdf-primitives";

export const CERTIFICATE_IMAGE_SRC = "/certificate.png";

// shortcut: four-digit suffixes can collide; use more digits if uniqueness is required.
export const formatCertificateId = (enrollmentId: string) => {
	let suffix = 0;
	for (const character of enrollmentId) {
		suffix = (suffix * 31 + character.charCodeAt(0)) % 10_000;
	}
	return `FJ-RC-1-${String(suffix).padStart(4, "0")}`;
};

const IMAGE_SIZE = { height: 2382, width: 3369 };
const PAGE_SIZE = {
	height: IMAGE_SIZE.height * (72 / 96),
	width: IMAGE_SIZE.width * (72 / 96),
};

// Positions are CSS pixels on the 3369 x 2382 image. Adjust x/y to move text.
const TEXT_POSITIONS = {
	studentName: { x: 260, y: 870 },
	completionDate: { x: 250, y: 2070 },
	enrollmentId: { x: 925, y: 2070 },
};

const toPagePoints = (pixels: number) => pixels * (72 / 96);

export const CERTIFICATE_PAGE_OPTIONS = {
	viewport: {
		height: pointToCssPixel(PAGE_SIZE.height),
		width: pointToCssPixel(PAGE_SIZE.width),
	},
};

const styles = StyleSheet.create({
	page: {
		height: PAGE_SIZE.height,
		margin: 0,
		overflow: "hidden",
		padding: 0,
		position: "relative",
		width: PAGE_SIZE.width,
	},
	background: {
		height: PAGE_SIZE.height,
		left: 0,
		position: "absolute",
		top: 0,
		width: PAGE_SIZE.width,
	},
	studentName: {
		color: "#263342",
		fontFamily: "Inter",
		fontSize: 80,
		fontWeight: "bold",
		left: toPagePoints(TEXT_POSITIONS.studentName.x),
		position: "absolute",
		top: toPagePoints(TEXT_POSITIONS.studentName.y),
		whiteSpace: "nowrap",
	},
	completionDate: {
		color: "#263342",
		fontFamily: "Inter",
		fontSize: 40,
		left: toPagePoints(TEXT_POSITIONS.completionDate.x),
		position: "absolute",
		top: toPagePoints(TEXT_POSITIONS.completionDate.y),
		whiteSpace: "nowrap",
	},
	enrollmentId: {
		color: "#263342",
		fontFamily: "Inter",
		fontSize: 40,
		left: toPagePoints(TEXT_POSITIONS.enrollmentId.x),
		position: "absolute",
		top: toPagePoints(TEXT_POSITIONS.enrollmentId.y),
		whiteSpace: "nowrap",
	},
});

export function CertificateDocument({
	studentName,
	completionDate,
	enrollmentId,
}: {
	studentName: string;
	completionDate: string;
	enrollmentId: string;
}) {
	return (
		<Document
			title="Course completion certificate"
			style={{ margin: 0, padding: 0 }}
		>
			<Page size={PAGE_SIZE} style={styles.page}>
				<Image src={CERTIFICATE_IMAGE_SRC} style={styles.background} />
				<Text style={styles.studentName}>{studentName}</Text>
				<Text style={styles.completionDate}>{completionDate}</Text>
				<Text style={styles.enrollmentId}>{enrollmentId}</Text>
			</Page>
		</Document>
	);
}
