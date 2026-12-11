"use client";

import { useQuery } from "@tanstack/react-query";
import { LESSON_FILES, type LessonFileKind } from "backend/config";
import { XIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { create } from "zustand";
import Loader from "@/components/loader";
import {
	Frame,
	FrameActions,
	FrameHeader,
	FramePanel,
	FrameTitle,
} from "@/components/reui/frame";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

type ViewedFile = { kind: LessonFileKind; url: string };

/**
 * A store, so opening a file only re-renders the panel and never the call
 * beside it.
 */
export const useLessonFileViewer = create<{
	file: ViewedFile | null;
	view: (file: ViewedFile) => void;
	close: () => void;
}>()((set) => ({
	file: null,
	view: (file) => set({ file }),
	close: () => set({ file: null }),
}));

/**
 * The call page's isolation headers block an iframe pointing at the bucket, so
 * the PDF is fetched here and shown from a local blob URL.
 */
function PdfFrame({ url, title }: { url: string; title: string }) {
	const { data, isError } = useQuery({
		queryKey: ["lesson-file-blob", url],
		queryFn: async () => {
			const res = await fetch(url);
			if (!res.ok) throw new Error(`Couldn't load the file (${res.status})`);
			return res.blob();
		},
		staleTime: Number.POSITIVE_INFINITY,
	});

	const [src, setSrc] = useState<string>();

	useEffect(() => {
		if (!data) return;
		const next = URL.createObjectURL(data);
		setSrc(next);
		return () => URL.revokeObjectURL(next);
	}, [data]);

	if (isError) {
		return (
			<Alert variant="destructive">
				<AlertTitle>Couldn't load the file</AlertTitle>
			</Alert>
		);
	}

	if (!src) return <Loader />;

	return <iframe src={src} title={title} className="size-full rounded-md" />;
}

export function LessonFileViewer() {
	const { file, close } = useLessonFileViewer();

	// The store outlives the page, so drop the file when leaving the call.
	useEffect(() => close, [close]);

	if (!file) return null;

	const { label } = LESSON_FILES[file.kind];

	return (
		<div className="min-h-0 flex-1 p-2">
			<Frame className="h-full">
				<FrameHeader>
					<FrameTitle>{label}</FrameTitle>
					<FrameActions>
						<Button
							variant="outline"
							size="icon-sm"
							aria-label="Close file"
							onClick={close}
						>
							<XIcon />
						</Button>
					</FrameActions>
				</FrameHeader>
				<FramePanel className="min-h-0 flex-1 p-0">
					<PdfFrame key={file.url} url={file.url} title={label} />
				</FramePanel>
			</Frame>
		</div>
	);
}
