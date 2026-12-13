import { call } from "@orpc/server";
import { analyticsRouter } from "backend/api";
import { getPDF } from "@/components/pdf";
import {
	CERTIFICATE_IMAGE_SRC,
	CERTIFICATE_PAGE_OPTIONS,
	CertificateDocument,
	formatCertificateId,
} from "@/components/pdf/blocks/certificate/certificate";
import { socials } from "@/lib/social";

export const dynamic = "force-dynamic";

export async function GET(
	request: Request,
	{ params }: { params: Promise<{ id: string }> },
) {
	const { id } = await params;
	const data = await call(analyticsRouter.courseCertificate, { id }, {});

	// Fetch through the public CloudFront domain for the fallback asset: the
	// Function URL never serves static assets, so request.url would 404.
	const { protocol } = new URL(request.url);
	const fallbackImageUrl = new URL(
		CERTIFICATE_IMAGE_SRC,
		`${protocol}//${socials.domain}`,
	);
	const certificateImage = await fetch(
		data.certificateUrl ?? fallbackImageUrl,
	).then((res) => {
		if (!res.ok) {
			throw new Error(`Failed to load certificate image: ${res.status}`);
		}
		return res.arrayBuffer();
	});
	const completedAt = data.completedAt ?? data.issuedAt;

	return await getPDF(
		<CertificateDocument
			completionDate={new Date(completedAt).toLocaleDateString("en-IN", {
				dateStyle: "long",
			})}
			enrollmentId={formatCertificateId(data.enrollmentId)}
			studentName={data.studentName}
		/>,
		{
			...CERTIFICATE_PAGE_OPTIONS,
			images: [{ src: CERTIFICATE_IMAGE_SRC, data: certificateImage }],
		},
	);
}
