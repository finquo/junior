"use client";

import { useQuery } from "@tanstack/react-query";
import { LESSON_FILES, LessonFileKindZod } from "backend/config";
import { ArrowUpRightIcon, DownloadIcon, FileTextIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import { api } from "@/hooks/api";
import { useHasRole } from "@/hooks/role";

/** One card per lesson file that exists. Hidden from students. */
export function LessonFileDownloads({ lessonId }: { lessonId: string }) {
	const canDownload = useHasRole([
		"admin",
		"scheduler",
		"teacher",
		"qa_auditor",
	]);
	const { data } = useQuery(
		api.core.lesson.files.queryOptions({
			input: { id: lessonId },
			enabled: canDownload,
		}),
	);

	return LessonFileKindZod.options.map((kind) => {
		const file = data?.[kind];
		if (!file) return null;

		return (
			<Item key={kind} variant="outline">
				<ItemMedia variant="icon">
					<FileTextIcon />
				</ItemMedia>
				<ItemContent>
					<ItemTitle>{LESSON_FILES[kind].label}</ItemTitle>
				</ItemContent>
				<ItemActions className="*:flex-1" style={{ flexBasis: "100%" }}>
					<Button asChild variant="outlier">
						<a href={file.url}>
							<DownloadIcon />
							Download
						</a>
					</Button>
					{file.viewUrl && (
						<Button asChild variant="outlier">
							<a href={file.viewUrl} target="_blank" rel="noreferrer">
								<ArrowUpRightIcon />
								Open in new window
							</a>
						</Button>
					)}
				</ItemActions>
			</Item>
		);
	});
}
