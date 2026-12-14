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
import { ArrowUpRightIcon } from "lucide-react";
import { useState } from "react";
import { Loader } from "../../../../_components/loader";

export function CourseCertificateDialog({
	enrollmentId,
	label = "Completed",
}: {
	enrollmentId: string;
	label?: string;
}) {
	const [loaded, setLoaded] = useState(false);
	const certificateUrl = `/certificates/${enrollmentId}`;

	return (
		<Dialog onOpenChange={(open) => !open && setLoaded(false)}>
			<DialogTrigger render={<Button />}>{label}</DialogTrigger>
			<DialogContent className="sm:max-w-4xl">
				<DialogHeader>
					<DialogTitle>Certificate of Completion</DialogTitle>
					<DialogDescription>
						Your course completion certificate.
					</DialogDescription>
				</DialogHeader>
				<div className="relative h-[60vh] w-full">
					{!loaded && (
						<div className="absolute inset-0 flex items-center justify-center">
							<Loader />
						</div>
					)}
					<iframe
						title="Certificate of Completion"
						src={certificateUrl}
						onLoad={() => setLoaded(true)}
						className="size-full"
					/>
				</div>
				<DialogFooter>
					<Button
						render={
							<a href={certificateUrl} target="_blank" rel="noreferrer" />
						}
						nativeButton={false}
					>
						<ArrowUpRightIcon />
						Open in new tab
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
