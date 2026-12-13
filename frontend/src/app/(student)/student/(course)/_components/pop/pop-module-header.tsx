"use client";

import { cn } from "cn";
import { Badge } from "design/ui/badge";
import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { type PopModule, popTone } from "./pop-state";

/** Module screen, top: big coloured header in the module's logo colour. */
export function PopModuleHeader({
	module,
	courseId,
}: {
	module: PopModule;
	courseId: string;
}) {
	const tone = popTone(module.position);
	const watched = module.videos.filter(
		(video) => video.status === "watched",
	).length;

	return (
		<header
			className={cn(
				"flex flex-col gap-3 rounded-base border-2 border-border p-5 shadow-shadow",
				tone.bg,
				tone.text,
			)}
		>
			<Link
				href={`/student/courses/${courseId}` as "/"}
				className="flex w-fit items-center gap-1 font-heading text-sm underline-offset-4 hover:underline"
			>
				<ArrowLeftIcon className="size-4" />
				My path
			</Link>
			<div className="flex flex-col gap-1">
				<span className="font-heading text-sm opacity-80">
					{`Module ${module.position}`}
				</span>
				<h1 className="font-heading text-2xl leading-tight">{module.name}</h1>
				{module.description && (
					<p className="text-sm opacity-90">{module.description}</p>
				)}
			</div>
			<div className="flex flex-wrap gap-2">
				<Badge variant="neutral">
					{`🎬 ${watched}/${module.videos.length} videos`}
				</Badge>
				{module.quiz.length > 0 && (
					<Badge variant="neutral">{`🏁 ${module.quiz.length} quiz questions`}</Badge>
				)}
			</div>
		</header>
	);
}
