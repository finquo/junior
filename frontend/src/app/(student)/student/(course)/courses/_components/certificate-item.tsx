import {
	Card,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { CardAction } from "@/components/ui/card";
import { CourseCertificateDialog } from "./certificate-dialog";

export function CertificateItemCard({
	enrollmentId,
}: {
	enrollmentId: string;
}) {
	return (
		<Card>
			<CardHeader>
				<CardTitle>Your certificate is ready</CardTitle>
				<CardDescription>
					Open your certificate of course completion.
				</CardDescription>
				<CardAction>
					<CourseCertificateDialog
						enrollmentId={enrollmentId}
						label="View certificate"
					/>
				</CardAction>
			</CardHeader>
		</Card>
	);
}
