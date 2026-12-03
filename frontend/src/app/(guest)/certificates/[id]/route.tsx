import { call } from "@orpc/server";
import { analyticsRouter } from "backend/api";
import { getPDF } from "@/components/pdf";
import {
	EventTicketDocument,
	TICKET_PAGE_OPTIONS,
} from "@/components/pdf/blocks/event-ticket/event-ticket";
import type { EventTicketSocialLink } from "@/components/pdf/blocks/event-ticket/event-ticket.types";
import { socials } from "@/lib/social";

export const dynamic = "force-dynamic";

const LOGO_SRC = "/logo.jpg";

const socialLinks: EventTicketSocialLink[] = [
	{ platform: "Website", url: socials.website },
	{ platform: "Instagram", url: socials.instagram },
	{ platform: "YouTube", url: socials.youtube },
	{ platform: "Email", url: socials.email },
];

export async function GET(
	request: Request,
	{ params }: { params: Promise<{ id: string }> },
) {
	const { id } = await params;
	// Fetch through the public CloudFront domain: the Function URL never serves
	// static assets, so request.url would 404. Each environment reads its own.
	const { protocol } = new URL(request.url);
	const logoUrl = new URL(LOGO_SRC, `${protocol}//${socials.domain}`);
	const [data, logo] = await Promise.all([
		call(analyticsRouter.courseCertificate, { id }, {}),
		fetch(logoUrl).then((res) => {
			if (!res.ok) {
				throw new Error(`Failed to load ${LOGO_SRC}: ${res.status}`);
			}
			return res.arrayBuffer();
		}),
	]);
	const completedAt = data.completedAt ?? data.issuedAt;

	return await getPDF(
		<EventTicketDocument
			data={{
				eventDate: new Date(completedAt).toLocaleDateString("en-IN", {
					dateStyle: "long",
				}),
				eventName: data.courseName,
				logoUrl: LOGO_SRC,
				organizer: socials.name,
				socialLinks,
				studentName: data.studentName,
				ticketNumber: data.enrollmentId,
				ticketType: "Certificate of Completion",
			}}
		/>,
		{
			...TICKET_PAGE_OPTIONS,
			images: [{ src: LOGO_SRC, data: logo }],
		},
	);
}
