import { call } from "@orpc/server";
import { googleFonts } from "@takumi-rs/helpers";
import { analyticsRouter } from "backend/api";
import { getPDF } from "@/components/pdf";
import { PdfcnThemeProvider } from "@/components/pdf/theme-provider";
import { socials } from "@/lib/social";
import {
	SLOT_REPORT_LOGO_SRC,
	SlotSummaryReport,
} from "../_components/slot-summary-report";
import {
	SLOT_REPORT_FONT_FAMILIES,
	SLOT_REPORT_FONTS,
} from "../_components/theme";

export const dynamic = "force-dynamic";

export async function GET(
	request: Request,
	{ params }: { params: Promise<{ id: string }> },
) {
	const { id } = await params;
	// Same as the certificate route: fetch the logo through the public domain.
	const { protocol } = new URL(request.url);
	const logoUrl = new URL(
		SLOT_REPORT_LOGO_SRC,
		`${protocol}//${socials.domain}`,
	);
	const [data, logo, fonts] = await Promise.all([
		call(analyticsRouter.slotReport, { id }, {}),
		fetch(logoUrl).then((res) => {
			if (!res.ok) {
				throw new Error(
					`Failed to load ${SLOT_REPORT_LOGO_SRC}: ${res.status}`,
				);
			}
			return res.arrayBuffer();
		}),
		googleFonts(SLOT_REPORT_FONTS),
	]);
	const pdf = await getPDF(
		<PdfcnThemeProvider theme={undefined}>
			<SlotSummaryReport data={data} />
		</PdfcnThemeProvider>,
		{
			fonts,
			fontFamilies: [...SLOT_REPORT_FONT_FAMILIES, "sans-serif"],
			margin: 0,
			images: [{ src: SLOT_REPORT_LOGO_SRC, data: logo }],
		},
	);
	pdf.headers.set("Cache-Control", "no-store");
	return pdf;
}
