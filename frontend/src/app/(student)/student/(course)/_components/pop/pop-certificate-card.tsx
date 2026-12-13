"use client";

import { cn } from "cn";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { LockIcon } from "lucide-react";
import { CourseCertificateDialog } from "../../courses/_components/certificate-dialog";

type CertificateStage = "ready" | "final-quiz" | "locked";

function getStage(completed: boolean, modulesLeft: number): CertificateStage {
	if (completed) return "ready";
	if (modulesLeft === 0) return "final-quiz";
	return "locked";
}

function getCopy(stage: CertificateStage, modulesLeft: number) {
	if (stage === "ready")
		return {
			title: "🎉 Your certificate is ready!",
			description: "You finished every module. Show it to your family!",
		};
	if (stage === "final-quiz")
		return {
			title: "One last step!",
			description: "Pass the final quiz above to unlock your certificate.",
		};
	const word = modulesLeft === 1 ? "module" : "modules";
	return {
		title: "Your certificate is waiting",
		description: `Finish ${modulesLeft} more ${word} to unlock it.`,
	};
}

/** A small, always-visible preview, blurred until it is earned. */
function CertificatePreview({
	courseName,
	studentName,
	locked,
}: {
	courseName: string;
	studentName: string;
	locked: boolean;
}) {
	return (
		<div className="relative overflow-hidden rounded-base border-2 border-border bg-secondary-background">
			<div
				className={cn(
					"flex flex-col items-center gap-1 px-4 py-6 text-center",
					locked && "select-none blur-[3px]",
				)}
			>
				<img src="/logo.svg" alt="" className="size-10" />
				<span className="font-heading text-foreground/60 text-xs uppercase tracking-widest">
					Certificate of completion
				</span>
				<span className="font-heading text-2xl">{studentName}</span>
				<span className="text-sm">{courseName}</span>
			</div>
			{locked && (
				<div className="absolute inset-0 flex items-center justify-center bg-secondary-background/40">
					<span className="flex size-14 items-center justify-center rounded-full border-2 border-border bg-secondary shadow-shadow">
						<LockIcon className="size-6" />
					</span>
				</div>
			)}
		</div>
	);
}

/** Course home, last card: the reward the whole path leads to. */
export function PopCertificateCard({
	courseName,
	studentName,
	enrollmentId,
	completed,
	modulesLeft,
}: {
	courseName: string;
	studentName: string;
	enrollmentId: string;
	completed: boolean;
	modulesLeft: number;
}) {
	const stage = getStage(completed, modulesLeft);
	const copy = getCopy(stage, modulesLeft);
	const variant = completed ? "amber" : "default";

	return (
		<Card id="certificate" variant={variant}>
			<CardHeader>
				<CardTitle>{copy.title}</CardTitle>
				<CardDescription>{copy.description}</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col gap-4">
				<CertificatePreview
					courseName={courseName}
					studentName={studentName}
					locked={!completed}
				/>
				{completed && (
					<CourseCertificateDialog
						label="See my certificate"
						enrollmentId={enrollmentId}
					/>
				)}
			</CardContent>
		</Card>
	);
}
