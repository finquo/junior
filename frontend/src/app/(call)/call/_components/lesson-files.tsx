"use client";

import { useQuery } from "@tanstack/react-query";
import { LESSON_FILES, LessonFileKindZod } from "backend/config";
import {
	ArrowUpRightIcon,
	DownloadIcon,
	EyeIcon,
	FileTextIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DrawerClose } from "@/components/ui/drawer";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import { api } from "@/hooks/api";
import { useHasRole } from "@/hooks/role";
import { useLessonFileViewer } from "./lesson-file-viewer";

/** One card per lesson file that exists. Hidden from students. */
export function LessonFileDownloads({ lessonId }: { lessonId: string }) {
	const canDownload = useHasRole([
		"admin",
		"scheduler",
		"teacher",
		"qa_auditor",
	]);
	const view = useLessonFileViewer((state) => state.view);
	const { data } = useQuery(
		api.core.lesson.files.queryOptions({
			input: { id: lessonId },
			enabled: canDownload,
		}),
	);

	// `enabled: false` still returns links cached by an earlier staff login.
	if (!canDownload) return null;

	return LessonFileKindZod.options.map((kind) => {
		const file = data?.[kind];
		if (!file) return null;
		const { viewUrl } = file;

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
					{viewUrl && (
						<>
							<DrawerClose asChild>
								<Button
									variant="outlier"
									onClick={() => view({ kind, url: viewUrl })}
								>
									<EyeIcon />
									View
								</Button>
							</DrawerClose>
							<Button asChild variant="outlier">
								<a href={viewUrl} target="_blank" rel="noreferrer">
									<ArrowUpRightIcon />
									Open
								</a>
							</Button>
						</>
					)}
				</ItemActions>
			</Item>
		);
	});
}
