"use client";

import {
	COURSE_VIDEO_THUMBNAIL_CONTENT_TYPES,
	CourseVideoThumbnailContentTypeZod,
} from "backend/config";
import { CircleAlertIcon, ImageIcon, ImageUpIcon, XIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
	Attachment,
	AttachmentAction,
	AttachmentActions,
	AttachmentContent,
	AttachmentDescription,
	AttachmentMedia,
	AttachmentTitle,
} from "@/components/ui/attachment";
import { Empty, EmptyDescription, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { formatBytes, useFileUpload } from "@/hooks/use-file-upload";

const THUMBNAIL_ACCEPT = COURSE_VIDEO_THUMBNAIL_CONTENT_TYPES.join(",");
const THUMBNAIL_MAX_SIZE = 5 * 1024 * 1024;

export const getThumbnailContentType = (file: File) =>
	CourseVideoThumbnailContentTypeZod.parse(file.type);

export async function uploadThumbnail(url: string, file: File) {
	const res = await fetch(url, {
		method: "PUT",
		headers: { "Content-Type": getThumbnailContentType(file) },
		body: file,
	});
	if (!res.ok) {
		throw new Error(`Thumbnail upload failed with status ${res.status}`);
	}
}

export function VideoThumbnailUpload({
	file,
	onFileChange,
	disabled,
	currentUrl = null,
}: {
	file: File | null;
	onFileChange: (file: File | null) => void;
	disabled: boolean;
	currentUrl?: string | null;
}) {
	const [
		{ files, isDragging, errors },
		{
			clearFiles,
			handleDragEnter,
			handleDragLeave,
			handleDragOver,
			handleDrop,
			openFileDialog,
			getInputProps,
		},
	] = useFileUpload({
		maxFiles: 1,
		maxSize: THUMBNAIL_MAX_SIZE,
		accept: THUMBNAIL_ACCEPT,
		multiple: false,
		onFilesChange: (next) => {
			const nextFile = next[0]?.file;
			onFileChange(nextFile instanceof File ? nextFile : null);
		},
	});

	const preview = (file && files[0]?.preview) || null;

	let selected: React.ReactNode = null;
	if (file) {
		const media = preview ? (
			<img src={preview} alt={file.name} />
		) : (
			<ImageIcon />
		);

		selected = (
			<Attachment
				className="w-fit"
				size="lg"
				orientation="thumbnail"
				state="done"
			>
				<AttachmentMedia variant="thumbnail">{media}</AttachmentMedia>
				<AttachmentContent>
					<AttachmentTitle>{file.name}</AttachmentTitle>
					<AttachmentDescription>
						{formatBytes(file.size)}
					</AttachmentDescription>
				</AttachmentContent>
				<AttachmentActions>
					<AttachmentAction
						type="button"
						variant="destructive"
						aria-label={`Remove ${file.name}`}
						disabled={disabled}
						onClick={(event) => {
							event.stopPropagation();
							clearFiles();
							onFileChange(null);
						}}
					>
						<XIcon />
					</AttachmentAction>
				</AttachmentActions>
			</Attachment>
		);
	} else if (currentUrl) {
		selected = (
			<Attachment className="w-fit" size="lg" orientation="thumbnail">
				<AttachmentMedia variant="thumbnail">
					<img src={currentUrl} alt="Current thumbnail" />
				</AttachmentMedia>
				<AttachmentContent>
					<AttachmentTitle>Current thumbnail</AttachmentTitle>
					<AttachmentDescription>
						Drop or choose an image to replace it.
					</AttachmentDescription>
				</AttachmentContent>
			</Attachment>
		);
	}

	return (
		<Field data-invalid={errors.length > 0}>
			<FieldLabel htmlFor="video-thumbnail">Thumbnail</FieldLabel>
			<FieldDescription>
				Optional. JPEG, PNG or WebP up to {formatBytes(THUMBNAIL_MAX_SIZE)}.
			</FieldDescription>
			<div
				role="button"
				tabIndex={file || disabled ? -1 : 0}
				aria-label="Upload thumbnail image"
				aria-disabled={disabled}
				className="rounded-xl border-3 border-dashed p-8 transition-colors"
				data-dragging={isDragging}
				onClick={() => {
					if (!file && !disabled) openFileDialog();
				}}
				onKeyDown={(event) => {
					if (file || disabled) return;
					if (event.key === "Enter" || event.key === " ") {
						event.preventDefault();
						openFileDialog();
					}
				}}
				onDragEnter={handleDragEnter}
				onDragLeave={handleDragLeave}
				onDragOver={handleDragOver}
				onDrop={handleDrop}
			>
				<input
					{...getInputProps({ id: "video-thumbnail", disabled })}
					className="sr-only"
				/>
				{selected || (
					<Empty>
						<ImageUpIcon className="text-primary" />
						<EmptyTitle>Upload thumbnail</EmptyTitle>
						<EmptyDescription>
							Drag and drop an image here, or press Enter to browse.
						</EmptyDescription>
					</Empty>
				)}
			</div>
			{errors.length > 0 && (
				<Alert variant="destructive">
					<CircleAlertIcon />
					<AlertTitle>Thumbnail error(s)</AlertTitle>
					<AlertDescription>
						{errors.map((error, index) => (
							<p key={index as number}>{error}</p>
						))}
					</AlertDescription>
				</Alert>
			)}
		</Field>
	);
}
