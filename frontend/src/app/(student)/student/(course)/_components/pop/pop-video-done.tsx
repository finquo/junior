"use client";

import { Button } from "design/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import Link from "next/link";
import { videoHref } from "../../videos/_components/video-neighbors";
import { type PopModule, type PopVideo, quizHref } from "./pop-state";

type Action = { href: string; label: string };

function getAction(
	module: PopModule | undefined,
	nextVideo: PopVideo | undefined,
	courseId: string | undefined,
): Action | null {
	const sameModule =
		!!nextVideo && !!module?.videos.some((video) => video.id === nextVideo.id);
	if (nextVideo && sameModule)
		return { href: videoHref(nextVideo.id), label: "Next video ▶" };

	const quizOpen = !!module && module.quiz.length > 0;
	if (module && quizOpen && module.quizState !== "passed")
		return { href: quizHref(module.id), label: "Take the quiz 🏁" };

	if (nextVideo)
		return { href: videoHref(nextVideo.id), label: "Next module ▶" };
	if (courseId)
		return { href: `/student/courses/${courseId}`, label: "Back to my path" };
	return null;
}

/** Video screen: shown when a video ends. One big "what next" button. */
export function PopVideoDone({
	title,
	description,
	module,
	nextVideo,
	courseId,
	onClose,
}: {
	title: string;
	description: string;
	module: PopModule | undefined;
	nextVideo: PopVideo | undefined;
	courseId: string | undefined;
	onClose: () => void;
}) {
	const action = getAction(module, nextVideo, courseId);

	return (
		<Card variant="main" size="sm">
			<CardHeader>
				<CardTitle className="text-xl">{`🎉 ${title}`}</CardTitle>
				<CardDescription className="text-main-foreground/90">
					{description}
				</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col gap-2 sm:flex-row-reverse">
				{action && (
					<Button
						size="lg"
						variant="amber"
						className="flex-1 text-base"
						nativeButton={false}
						render={<Link href={action.href as "/"} />}
					>
						{action.label}
					</Button>
				)}
				<Button variant="neutral" size="lg" onClick={onClose}>
					Stay here
				</Button>
			</CardContent>
		</Card>
	);
}
