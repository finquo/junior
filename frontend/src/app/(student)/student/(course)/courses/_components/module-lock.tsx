"use client";

import {
	Attachment,
	AttachmentContent,
	AttachmentDescription,
	AttachmentMedia,
	AttachmentTitle,
	AttachmentTrigger,
} from "design/ui/attachment";
import { Badge } from "design/ui/badge";
import { ClockIcon, LockIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { API_Returns } from "@/lib/api";
import { refreshProgress } from "../../_components/refresh-progress";

type Module = API_Returns["student"]["getCourseVideoGroups"][number];

function formatRemaining(ms: number) {
	const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
	const days = Math.floor(totalSeconds / 86400);
	const hours = Math.floor((totalSeconds % 86400) / 3600);
	const minutes = Math.floor((totalSeconds % 3600) / 60);
	const seconds = totalSeconds % 60;
	const parts: string[] = [];

	if (days > 0) parts.push(`${days}d`);
	if (hours > 0 || days > 0) parts.push(`${hours}h`);
	if (minutes > 0 || hours > 0 || days > 0) parts.push(`${minutes}m`);
	parts.push(`${seconds}s`);

	return parts.join(" ");
}

function Countdown({ unlockAt }: { unlockAt: Date | string }) {
	const end = new Date(unlockAt).getTime();
	const [remaining, setRemaining] = useState(() => end - Date.now());

	useEffect(() => {
		const update = () => {
			const next = end - Date.now();
			setRemaining(next);
			if (next > 0) return;
			window.clearInterval(interval);
			refreshProgress();
		};
		const interval = window.setInterval(update, 1000);
		return () => window.clearInterval(interval);
	}, [end]);

	return formatRemaining(remaining);
}

/** What the student has to do before this module opens. */
function getBlockerMessage(blockedBy: Module["blockedBy"]) {
	if (!blockedBy) return "Finish the module before to open this.";

	const name = `Module ${blockedBy.position}: ${blockedBy.name}`;
	if (blockedBy.videosLeft > 0) {
		const videos = blockedBy.videosLeft === 1 ? "video" : "videos";
		return `Watch ${blockedBy.videosLeft} more ${videos} in ${name}.`;
	}
	if (blockedBy.quizState === "review") {
		return `Your quiz in ${name} is waiting for mentor review.`;
	}
	if (blockedBy.quizState === "retake") {
		return `Retake the quiz in ${name} and get every answer right.`;
	}
	return `Take the quiz in ${name}.`;
}

export function ModuleLockBadge({ module }: { module: Module }) {
	if (!module.locked) return null;

	if (module.lockReason === "timer" && module.unlockAt) {
		return (
			<Badge variant="amber">
				<ClockIcon />
				Opens in <Countdown unlockAt={module.unlockAt} />
			</Badge>
		);
	}

	return (
		<Badge variant="orange">
			<LockIcon />
			Locked
		</Badge>
	);
}

export function ModuleLockedItem({ module }: { module: Module }) {
	const timer = module.lockReason === "timer" ? module.unlockAt : null;
	const Icon = timer ? ClockIcon : LockIcon;
	const title = timer ? "Short break before the next module" : "Locked";
	const description = timer ? (
		<>
			Opens in <Countdown unlockAt={timer} />
		</>
	) : (
		getBlockerMessage(module.blockedBy)
	);

	return (
		<Attachment className="w-full border-dashed" orientation="horizontal">
			<AttachmentMedia>
				<Icon />
			</AttachmentMedia>
			<AttachmentContent className="flex flex-col">
				<AttachmentTitle>{title}</AttachmentTitle>
				<AttachmentDescription className="whitespace-normal">
					{description}
				</AttachmentDescription>
			</AttachmentContent>
			{module.blockedBy && (
				<AttachmentTrigger
					aria-label={`Go to ${module.blockedBy.name}`}
					render={<Link href={`/student/modules/${module.blockedBy.id}`} />}
				/>
			)}
		</Attachment>
	);
}
