"use client";

import { Button } from "design/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "design/ui/dialog";
import { ExternalLinkIcon } from "lucide-react";

export function CourseCertificateDialog({
	enrollmentId,
	label = "Completed",
}: {
	enrollmentId: string;
	label?: string;
}) {
	const certificateUrl = `/certificates/${enrollmentId}`;

	return (
		<Dialog>
			<DialogTrigger render={<Button />}>{label}</DialogTrigger>
			<DialogContent className="sm:max-w-4xl">
				<DialogHeader>
					<DialogTitle>Certificate of Completion</DialogTitle>
					<DialogDescription>
						Your course completion certificate.
					</DialogDescription>
				</DialogHeader>
				<iframe
					title="Certificate of Completion"
					src={certificateUrl}
					className="h-[60vh] w-full"
				/>
				<DialogFooter>
					<Button
						render={
							<a href={certificateUrl} target="_blank" rel="noreferrer" />
						}
						nativeButton={false}
					>
						<ExternalLinkIcon />
						Open in new tab
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
