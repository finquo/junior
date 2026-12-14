"use client";

import { Button } from "design/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { Progress, ProgressLabel } from "design/ui/progress";
import { PlayIcon } from "lucide-react";
import Link from "next/link";
import {
	countDone,
	currentModule,
	isModuleDone,
	nextStepHref,
	type PopModule,
} from "./state";

function firstName(name: string | undefined) {
	const first = name?.trim().split(" ")[0];
	if (!first) return "there";
	return first;
}

/** Course home, top card: who you are, how far you got, one big button. */
export function PopCourseHero({
	courseName,
	studentName,
	modules,
}: {
	courseName: string;
	studentName: string;
	modules: PopModule[];
}) {
	const done = countDone(modules);
	const total = modules.length;
	const percent = total > 0 ? Math.round((done / total) * 100) : 0;
	const current = currentModule(modules);
	const hasStarted = modules.some(
		(m) => isModuleDone(m) || m.videos.some((v) => v.status === "watched"),
	);

	return (
		<Card variant="main">
			<CardHeader>
				<CardDescription className="font-heading text-main-foreground/90">
					{courseName}
				</CardDescription>
				<CardTitle className="text-2xl">{`Hi ${firstName(studentName)} 👋`}</CardTitle>
			</CardHeader>
			<CardContent className="flex flex-col gap-4">
				<Progress
					value={percent}
					aria-label="Course progress"
					className="[&_[data-slot=progress-indicator]]:bg-success"
				>
					<ProgressLabel className="text-foreground">
						{`${done} of ${total} modules done`}
					</ProgressLabel>
				</Progress>
				{current && (
					<Button
						size="lg"
						variant="amber"
						className="w-full text-base"
						nativeButton={false}
						render={<Link href={nextStepHref(current)} />}
					>
						<PlayIcon />
						{`${hasStarted ? "Continue" : "Start"} · Module ${current.position}`}
					</Button>
				)}
			</CardContent>
		</Card>
	);
}
