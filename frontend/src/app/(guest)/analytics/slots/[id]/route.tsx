import { call } from "@orpc/server";
import { analyticsRouter } from "backend/api";
import { getPDF } from "@/components/pdf";
import { PdfcnThemeProvider } from "@/components/pdf/theme-provider";
import { socials } from "@/lib/social";
import {
	SLOT_REPORT_LOGO_SRC,
	SlotSummaryReport,
} from "../_components/slot-summary-report";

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
	const [data, logo] = await Promise.all([
		call(analyticsRouter.slotReport, { id }, {}),
		fetch(logoUrl).then((res) => {
			if (!res.ok) {
				throw new Error(
					`Failed to load ${SLOT_REPORT_LOGO_SRC}: ${res.status}`,
				);
			}
			return res.arrayBuffer();
		}),
	]);
	return await getPDF(
		<PdfcnThemeProvider theme={undefined}>
			<SlotSummaryReport data={data} />
		</PdfcnThemeProvider>,
		{
			margin: 0,
			images: [{ src: SLOT_REPORT_LOGO_SRC, data: logo }],
		},
	);
}
