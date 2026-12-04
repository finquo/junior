import { getPDF } from "@/components/pdf";
import {
	CERTIFICATE_IMAGE_SRC,
	CERTIFICATE_PAGE_OPTIONS,
	CertificateDocument,
	formatCertificateId,
} from "@/components/pdf/blocks/certificate/certificate";
import { socials } from "@/lib/social";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
	// Fetch through the public CloudFront domain: the Function URL never serves
	// static assets, so request.url would 404. Each environment reads its own.
	const { protocol } = new URL(request.url);
	const certificateImageUrl = new URL(
		CERTIFICATE_IMAGE_SRC,
		`${protocol}//${socials.domain}`,
	);
	const certificateImageResponse = await fetch(certificateImageUrl);
	if (!certificateImageResponse.ok) {
		throw new Error(
			`Failed to load ${CERTIFICATE_IMAGE_SRC}: ${certificateImageResponse.status}`,
		);
	}
	const certificateImage = await certificateImageResponse.arrayBuffer();

	return await getPDF(
		<CertificateDocument
			completionDate="December 3, 2026"
			enrollmentId={formatCertificateId("CERT-00001")}
			studentName="Rajat Sandeep Sen"
		/>,
		{
			...CERTIFICATE_PAGE_OPTIONS,
			images: [{ src: CERTIFICATE_IMAGE_SRC, data: certificateImage }],
		},
	);
}
