"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import {
	getLessonFileContentType,
	LESSON_FILES,
	type LessonFileKind,
} from "backend/config";
import {
	DownloadIcon,
	FileTextIcon,
	Trash2Icon,
	UploadIcon,
} from "lucide-react";
import { sileo as toast } from "sileo";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";
import { api, refetchAPIs } from "@/hooks/api";
import { useHasRole } from "@/hooks/role";
import { formatBytes, useFileUpload } from "@/hooks/use-file-upload";
import { orpc } from "@/lib/api";

async function uploadLessonFile(id: string, kind: LessonFileKind, file: File) {
	const contentType = getLessonFileContentType(kind, file.name);
	if (!contentType) throw new Error("File type not allowed");

	const { url } = await orpc.core.lesson.fileUploadUrl({
		id,
		kind,
		contentType,
		size: file.size,
	});
	if (!url) throw new Error("Couldn't start the upload");

	const res = await fetch(url, {
		method: "PUT",
		headers: { "Content-Type": contentType },
		body: file,
	});
	if (!res.ok) throw new Error(`Upload failed (${res.status})`);
}

function LessonFileRow({
	lessonId,
	kind,
	url,
	isLoading,
}: {
	lessonId: string;
	kind: LessonFileKind;
	url: string | null;
	isLoading: boolean;
}) {
	const canEdit = useHasRole(["admin", "scheduler"]);
	const { label, maxSize, types } = LESSON_FILES[kind];
	const extensions = Object.keys(types).join(",");

	const refetch = () =>
		refetchAPIs([
			api.core.lesson.files.queryKey({ input: { id: lessonId } }),
			api.core.lesson.fileList.queryKey(),
		]);

	const upload = useMutation({
		mutationFn: (file: File) => uploadLessonFile(lessonId, kind, file),
		onSuccess: () => {
			toast.success({ title: `${label} uploaded` });
			refetch();
		},
		onError: (error) => {
			toast.error({ title: error.message });
		},
	});

	const remove = useMutation(
		api.core.lesson.removeFile.mutationOptions({
			onSuccess: () => {
				toast.success({ title: `${label} removed` });
				refetch();
			},
		}),
	);

	const [, { openFileDialog, getInputProps, clearFiles }] = useFileUpload({
		maxSize,
		accept: extensions,
		onFilesAdded: (added) => {
			const file = added[0]?.file;
			if (file instanceof File) upload.mutate(file);
			clearFiles();
		},
		onError: (errors) => {
			toast.error({ title: errors.join("\n") });
		},
	});

	const status = url ? "Uploaded" : "Not uploaded";
	const description = isLoading ? "Checking…" : status;
	const hint = canEdit ? ` · ${extensions} up to ${formatBytes(maxSize)}` : "";
	const uploadIcon = upload.isPending ? <Spinner /> : <UploadIcon />;
	const removeIcon = remove.isPending ? <Spinner /> : <Trash2Icon />;

	return (
		<Item variant="muted">
			<ItemMedia variant="icon">
				<FileTextIcon />
			</ItemMedia>
			<ItemContent>
				<ItemTitle>{label}</ItemTitle>
				<ItemDescription>
					{description}
					{hint}
				</ItemDescription>
			</ItemContent>
			<ItemActions>
				{url && (
					<ButtonGroup>
						<Button asChild variant="outline" size="sm">
							<a href={url}>
								<DownloadIcon />
								Download
							</a>
						</Button>
						{canEdit && (
							<Button
								variant="destructive"
								size="sm"
								disabled={remove.isPending}
								onClick={() => remove.mutate({ id: lessonId, kind })}
							>
								{removeIcon}
								Remove
							</Button>
						)}
					</ButtonGroup>
				)}
				{canEdit && !url && !isLoading && (
					<>
						<input {...getInputProps()} className="sr-only" />
						<Button
							variant="outline"
							size="sm"
							disabled={upload.isPending}
							onClick={openFileDialog}
						>
							{uploadIcon}
							Upload
						</Button>
					</>
				)}
			</ItemActions>
		</Item>
	);
}

export function LessonFilesCard({ lessonId }: { lessonId: string }) {
	const { data, isPending } = useQuery(
		api.core.lesson.files.queryOptions({ input: { id: lessonId } }),
	);

	return (
		<Card size="sm">
			<CardHeader>
				<CardTitle>Files</CardTitle>
				<CardDescription>
					Optional guide and worksheet for this lesson.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<ItemGroup>
					<LessonFileRow
						lessonId={lessonId}
						kind="guide"
						url={data?.guide?.url ?? null}
						isLoading={isPending}
					/>
					<LessonFileRow
						lessonId={lessonId}
						kind="worksheet"
						url={data?.worksheet?.url ?? null}
						isLoading={isPending}
					/>
				</ItemGroup>
			</CardContent>
		</Card>
	);
}
