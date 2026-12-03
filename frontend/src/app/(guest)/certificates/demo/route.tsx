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

export async function GET(request: Request) {
	// Fetch through the public CloudFront domain: the Function URL never serves
	// static assets, so request.url would 404. Each environment reads its own.
	const { protocol } = new URL(request.url);
	const logoUrl = new URL(LOGO_SRC, `${protocol}//${socials.domain}`);
	const logoRes = await fetch(logoUrl);
	if (!logoRes.ok) {
		throw new Error(`Failed to load ${LOGO_SRC}: ${logoRes.status}`);
	}
	const logo = await logoRes.arrayBuffer();

	return await getPDF(
		<EventTicketDocument
			data={{
				eventDate: "December 3, 2026",
				eventName: "Introduction to Investing",
				logoUrl: LOGO_SRC,
				organizer: socials.name,
				socialLinks,
				studentName: "Jane Doe",
				ticketNumber: "CERT-00001",
				ticketType: "Certificate of Completion",
			}}
		/>,
		{
			...TICKET_PAGE_OPTIONS,
			images: [{ src: LOGO_SRC, data: logo }],
		},
	);
}
