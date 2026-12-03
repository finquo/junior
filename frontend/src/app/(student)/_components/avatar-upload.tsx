"use client";

import {
	PROFILE_IMAGE_CONTENT_TYPES,
	PROFILE_IMAGE_MAX_SIZE,
	ProfileImageContentTypeZod,
} from "backend/config";
import { cn } from "cn";
import { Alert, AlertDescription, AlertTitle } from "design/ui/alert";
import { Button } from "design/ui/button";
import { CircleAlertIcon, UserIcon, XIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatBytes, useFileUpload } from "@/hooks/use-file-upload";
import { orpc } from "@/lib/api";

/**
 * Upload a picked picture: presigned PUT to `profile/<userId>`, then point
 * `user.image` at it. Never save the blob preview URL instead.
 */
export async function uploadProfileImage(file: File) {
	const contentType = ProfileImageContentTypeZod.parse(file.type);
	const { url } = await orpc.common.profileImageUploadUrl({ contentType });
	if (!url) throw new Error("Couldn't start the picture upload");

	const res = await fetch(url, {
		method: "PUT",
		headers: { "Content-Type": contentType },
		body: file,
	});
	if (!res.ok) throw new Error(`Picture upload failed (${res.status})`);

	await orpc.common.saveProfileImage();
}

/** Neo copy of `@/components/avatar-upload` for the student area. */
export function AvatarUpload({
	maxSize = PROFILE_IMAGE_MAX_SIZE,
	className,
	onFileChange,
	defaultAvatar,
	accept = PROFILE_IMAGE_CONTENT_TYPES.join(","),
}: {
	maxSize?: number;
	className?: string;
	onFileChange?: (url: string | null, file: File | null) => void;
	accept?: string;
	defaultAvatar?: string;
}) {
	const [isDefaultRemoved, setIsDefaultRemoved] = useState(false);

	const [
		{ files, isDragging, errors },
		{
			removeFile,
			handleDragEnter,
			handleDragLeave,
			handleDragOver,
			handleDrop,
			openFileDialog,
			getInputProps,
		},
	] = useFileUpload({
		maxFiles: 1,
		maxSize,
		accept,
		multiple: false,
	});

	const currentFile = files[0];
	const previewUrl =
		currentFile?.preview || (!isDefaultRemoved ? defaultAvatar : null);

	const onFileChangeRef = useRef(onFileChange);
	onFileChangeRef.current = onFileChange;

	const isInitialMount = useRef(true);

	// Reset removal state if defaultAvatar changes
	useEffect(() => {
		setIsDefaultRemoved(false);
	}, [defaultAvatar]);

	// Safely notify parent with URL or null
	useEffect(() => {
		if (isInitialMount.current) {
			isInitialMount.current = false;
			return;
		}

		if (currentFile?.preview) {
			setIsDefaultRemoved(false);
			onFileChangeRef.current?.(
				currentFile.preview,
				currentFile.file instanceof File ? currentFile.file : null,
			);
		} else if (isDefaultRemoved) {
			onFileChangeRef.current?.(null, null);
		}
	}, [currentFile, isDefaultRemoved]);

	const handleRemove = (e: React.MouseEvent) => {
		e.stopPropagation();
		if (currentFile) {
			removeFile(currentFile.id);
		}
		setIsDefaultRemoved(true);
		onFileChangeRef.current?.(null, null);
	};

	const status = currentFile
		? "Avatar uploaded"
		: previewUrl
			? "Current avatar"
			: "Upload avatar";

	return (
		<div className={cn("flex flex-col items-center gap-4", className)}>
			<div className="relative">
				<button
					type="button"
					aria-label="Choose avatar"
					className={cn(
						"relative size-24 cursor-pointer overflow-hidden rounded-base border-2 border-border bg-secondary-background shadow-shadow transition-all hover:translate-x-boxShadowX hover:translate-y-boxShadowY hover:shadow-none",
						isDragging && "bg-main",
						!previewUrl && "border-dashed",
					)}
					onDragEnter={handleDragEnter}
					onDragLeave={handleDragLeave}
					onDragOver={handleDragOver}
					onDrop={handleDrop}
					onClick={openFileDialog}
				>
					<input {...getInputProps()} className="sr-only" />

					{previewUrl && (
						<img
							src={previewUrl}
							alt="Avatar"
							className="size-full object-cover"
						/>
					)}
					{!previewUrl && (
						<span className="flex size-full items-center justify-center">
							<UserIcon className="size-6" />
						</span>
					)}
				</button>

				{previewUrl && (
					<Button
						type="button"
						size="icon-xs"
						variant="orange"
						onClick={handleRemove}
						className="absolute -top-2 -right-2 z-10"
						aria-label="Remove avatar"
					>
						<XIcon />
					</Button>
				)}
			</div>

			<div className="space-y-0.5 text-center">
				<p className="font-heading text-sm">{status}</p>
				<p className="font-base text-foreground/70 text-xs">
					JPG, PNG or WebP up to {formatBytes(maxSize)}
				</p>
			</div>

			{errors.length > 0 && (
				<Alert variant="destructive">
					<CircleAlertIcon />
					<AlertTitle>File upload error(s)</AlertTitle>
					<AlertDescription>
						{errors.map((error, index) => (
							<p key={index as number}>{error}</p>
						))}
					</AlertDescription>
				</Alert>
			)}
		</div>
	);
}
