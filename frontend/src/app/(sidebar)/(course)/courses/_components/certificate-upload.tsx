"use client";

import {
	COURSE_CERTIFICATE_CONTENT_TYPES,
	COURSE_CERTIFICATE_MAX_SIZE,
	CourseCertificateContentTypeZod,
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
import { orpc } from "@/lib/api";

const CERTIFICATE_ACCEPT = COURSE_CERTIFICATE_CONTENT_TYPES.join(",");

export const getCertificateContentType = (file: File) =>
	CourseCertificateContentTypeZod.parse(file.type);

export async function uploadCourseCertificate(courseId: string, file: File) {
	const contentType = getCertificateContentType(file);
	const { url } = await orpc.core.course.certificateUploadUrl({
		id: courseId,
		contentType,
	});
	if (!url) throw new Error("Failed to start certificate upload");
	const res = await fetch(url, {
		method: "PUT",
		headers: { "Content-Type": contentType },
		body: file,
	});
	if (!res.ok) {
		throw new Error(`Certificate upload failed with status ${res.status}`);
	}
}

export function CourseCertificateUpload({
	file,
	onFileChange,
	disabled,
	currentUrl = null,
	onRemoveCurrent,
}: {
	file: File | null;
	onFileChange: (file: File | null) => void;
	disabled: boolean;
	currentUrl?: string | null;
	onRemoveCurrent?: () => void;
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
		maxSize: COURSE_CERTIFICATE_MAX_SIZE,
		accept: CERTIFICATE_ACCEPT,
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
					<img src={currentUrl} alt="Current certificate" />
				</AttachmentMedia>
				<AttachmentContent>
					<AttachmentTitle>Current certificate</AttachmentTitle>
					<AttachmentDescription>
						Drop or choose an image to replace it.
					</AttachmentDescription>
				</AttachmentContent>
				{onRemoveCurrent && (
					<AttachmentActions>
						<AttachmentAction
							type="button"
							variant="destructive"
							aria-label="Remove current certificate"
							disabled={disabled}
							onClick={(event) => {
								event.stopPropagation();
								onRemoveCurrent();
							}}
						>
							<XIcon />
						</AttachmentAction>
					</AttachmentActions>
				)}
			</Attachment>
		);
	}

	return (
		<Field data-invalid={errors.length > 0}>
			<FieldLabel htmlFor="course-certificate">Certificate Image</FieldLabel>
			<FieldDescription>
				Optional. JPEG, PNG or WebP up to{" "}
				{formatBytes(COURSE_CERTIFICATE_MAX_SIZE)} (3369 × 2382 px). Uses the
				default certificate if not uploaded.
			</FieldDescription>
			<div
				role="button"
				tabIndex={file || disabled ? -1 : 0}
				aria-label="Upload certificate image"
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
					{...getInputProps({ id: "course-certificate", disabled })}
					className="sr-only"
				/>
				{selected || (
					<Empty>
						<ImageUpIcon className="text-primary" />
						<EmptyTitle>Upload certificate</EmptyTitle>
						<EmptyDescription>
							Drag and drop an image here, or press Enter to browse.
						</EmptyDescription>
					</Empty>
				)}
			</div>
			{errors.length > 0 && (
				<Alert variant="destructive">
					<CircleAlertIcon />
					<AlertTitle>Certificate error(s)</AlertTitle>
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
