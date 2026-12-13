"use client";

import { Button } from "design/ui/button";
import { ArrowRightIcon, FlagIcon, PlayIcon } from "lucide-react";
import Link from "next/link";
import { videoHref } from "../../videos/_components/video-neighbors";
import {
	moduleHref,
	nextModule,
	nextStep,
	type PopModule,
	quizHref,
} from "./pop-state";

type Action = { href: string; label: string; icon: "play" | "quiz" | "next" };

function getAction(
	module: PopModule,
	modules: PopModule[],
	courseId: string,
): Action | null {
	const step = nextStep(module);
	if (step.kind === "locked") return null;
	if (step.kind === "video")
		return {
			href: videoHref(step.video.id),
			label: `Watch: ${step.video.name}`,
			icon: "play",
		};
	if (step.kind === "quiz")
		return { href: quizHref(module.id), label: "Start the quiz", icon: "quiz" };

	const after = nextModule(modules, module);
	if (after)
		return {
			href: moduleHref(after.id),
			label: `Next: Module ${after.position}`,
			icon: "next",
		};
	return {
		href: `/student/courses/${courseId}#certificate`,
		label: "See my certificate",
		icon: "next",
	};
}

function ActionIcon({ icon }: { icon: Action["icon"] }) {
	if (icon === "play") return <PlayIcon />;
	if (icon === "quiz") return <FlagIcon />;
	return <ArrowRightIcon />;
}

/**
 * Module screen: the one big button. On phones it floats just above the
 * student bottom nav, so the next step is always under the thumb.
 */
export function PopActionBar({
	module,
	modules,
	courseId,
}: {
	module: PopModule;
	modules: PopModule[];
	courseId: string;
}) {
	const action = getAction(module, modules, courseId);
	if (!action) return null;

	return (
		<div className="fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 px-4 md:static md:px-0">
			<Button
				size="lg"
				variant="amber"
				className="h-14 w-full text-base"
				nativeButton={false}
				render={<Link href={action.href as "/"} />}
			>
				<ActionIcon icon={action.icon} />
				<span className="truncate">{action.label}</span>
			</Button>
		</div>
	);
}
