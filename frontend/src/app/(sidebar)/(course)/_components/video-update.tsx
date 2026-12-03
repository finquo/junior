"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { SaveIcon } from "lucide-react";
import { useState } from "react";
import { sileo as toast } from "sileo";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import {
	Drawer,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
	DrawerHeader,
	DrawerInner,
	DrawerTitle,
	DrawerTrigger,
} from "@/components/ui/drawer";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { api, refetchAPIs } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import type { GetFormZod } from "@/lib/utils";
import { VideoFramePicker } from "./video-frame-picker";
import { VideoQuizSelect } from "./video-quiz-select";
import { videoUpdateFormSchema } from "./video-schema";
import {
	getThumbnailContentType,
	uploadThumbnail,
	VideoThumbnailUpload,
} from "./video-thumbnail-upload";
import { VideoUpdateSource } from "./video-update-source";

type VideoRecord = API_Returns["core"]["video"]["list"][number];

export function VideoUpdateForm({
	courseId,
	video,
	children,
}: {
	courseId: string;
	video: VideoRecord;
	children: React.ReactElement;
}) {
	const [thumbnail, setThumbnail] = useState<File | null>(null);
	const [thumbnailAt, setThumbnailAt] = useState<number>();
	const [isUploading, setIsUploading] = useState(false);

	const thumbnailUploadUrl = useMutation(
		api.stream.thumbnailUploadUrl.mutationOptions({}),
	);
	const captureThumbnail = useMutation(
		api.stream.captureThumbnail.mutationOptions({
			onSuccess: () => {
				setThumbnailAt(undefined);
				toast.success({
					title: "Frame capture started",
					description: "The thumbnail will appear in a few minutes.",
				});
			},
			onError: (err) => {
				toast.error({ title: err.message || "Failed to capture frame" });
			},
		}),
	);

	const invalidate = () => {
		refetchAPIs([
			api.core.video.list.queryKey({ input: { course: courseId } }),
			api.core.video.get.queryKey({ input: { id: video.id } }),
			api.core.module.list.queryKey({ input: { course: courseId } }),
			api.core.course.get.queryKey({ input: { id: courseId } }),
		]);
	};

	const update = useMutation(
		api.core.video.update.mutationOptions({
			onSuccess: () => {
				invalidate();
				toast.success({ title: "Video updated" });
			},
			onError: (err) => {
				toast.error({ title: err.message || "Failed to update video" });
			},
		}),
	);

	const isPending =
		update.isPending ||
		thumbnailUploadUrl.isPending ||
		captureThumbnail.isPending ||
		isUploading;

	const form = useForm({
		defaultValues: {
			name: video.name,
			description: video.description ?? undefined,
			tryAt: video.tryAt ?? undefined,
			quizId: video.quizId ?? undefined,
		} as z.infer<typeof videoUpdateFormSchema>,
		validators: {
			onSubmit: videoUpdateFormSchema as GetFormZod<
				typeof videoUpdateFormSchema
			>,
		},
		onSubmit: async ({ value }) => {
			if (thumbnail) {
				setIsUploading(true);
				try {
					const { url } = await thumbnailUploadUrl.mutateAsync({
						videoId: video.id,
						contentType: getThumbnailContentType(thumbnail),
					});
					if (!url) throw new Error("Thumbnail upload URL was not returned");
					await uploadThumbnail(url, thumbnail);
					setThumbnail(null);
				} catch (error) {
					const message =
						error instanceof Error
							? error.message
							: "Failed to upload thumbnail";
					toast.error({ title: message });
					return;
				} finally {
					setIsUploading(false);
				}
			} else if (thumbnailAt !== undefined) {
				// A manually chosen image wins over a picked frame.
				try {
					await captureThumbnail.mutateAsync({
						videoId: video.id,
						thumbnailAt,
					});
				} catch {
					return;
				}
			}

			await update.mutateAsync({
				id: video.id,
				name: value.name.trim(),
				description: value.description?.trim() || null,
				tryAt: value.tryAt ?? null,
				quizId: value.quizId ?? null,
			});
		},
	});

	return (
		<Drawer>
			<DrawerTrigger asChild>{children}</DrawerTrigger>
			<DrawerContent>
				<DrawerHeader>
					<DrawerTitle>Edit Video</DrawerTitle>
					<DrawerDescription>Update video metadata.</DrawerDescription>
				</DrawerHeader>
				<DrawerInner>
					<form
						id={`video-form-${video.id}`}
						onSubmit={(event) => {
							event.preventDefault();
							event.stopPropagation();
							form.handleSubmit();
						}}
					>
						<FieldGroup>
							<form.Field
								name="name"
								children={(field) => {
									const isInvalid =
										field.state.meta.isTouched && !field.state.meta.isValid;
									return (
										<Field data-invalid={isInvalid}>
											<FieldLabel htmlFor={field.name}>Video Name</FieldLabel>
											<Input
												id={field.name}
												name={field.name}
												placeholder="What is compounding?"
												value={field.state.value ?? ""}
												onBlur={field.handleBlur}
												onChange={(event) =>
													field.handleChange(event.target.value)
												}
												aria-invalid={isInvalid}
												disabled={isPending}
											/>
											{isInvalid && (
												<FieldError
													errors={field.state.meta.errors.map((err) =>
														typeof err === "string" ? { message: err } : err,
													)}
												/>
											)}
										</Field>
									);
								}}
							/>

							<form.Field
								name="description"
								children={(field) => (
									<Field>
										<FieldLabel htmlFor={field.name}>Description</FieldLabel>
										<Textarea
											id={field.name}
											name={field.name}
											placeholder="What this video covers..."
											value={field.state.value ?? ""}
											onBlur={field.handleBlur}
											onChange={(event) =>
												field.handleChange(event.target.value || undefined)
											}
											disabled={isPending}
										/>
										<FieldDescription>
											Optional video description.
										</FieldDescription>
									</Field>
								)}
							/>

							{video.module ? (
								<form.Field
									name="quizId"
									children={(field) => (
										<VideoQuizSelect
											moduleId={video.module}
											value={field.state.value ?? undefined}
											disabled={isPending}
											onValueChange={field.handleChange}
										/>
									)}
								/>
							) : (
								<Field>
									<FieldLabel>Quiz</FieldLabel>
									<FieldDescription>No module assigned.</FieldDescription>
								</Field>
							)}

							<VideoUpdateSource
								videoId={video.id}
								thumbnailSelected={thumbnail !== null}
								thumbnailAt={thumbnailAt}
								onThumbnailAtChange={setThumbnailAt}
								disabled={isPending}
							>
								{({ src, hls }) => (
									<form.Field
										name="tryAt"
										children={(field) => (
											<VideoFramePicker
												src={src}
												hls={hls}
												id="video-try-at"
												label="Try At"
												description="Optional. The video pauses at this point to show the selected quiz."
												value={field.state.value ?? undefined}
												onValueChange={field.handleChange}
												onClear={() => field.handleChange(undefined)}
												disabled={isPending}
												ignored={false}
											/>
										)}
									/>
								)}
							</VideoUpdateSource>

							<VideoThumbnailUpload
								file={thumbnail}
								onFileChange={setThumbnail}
								disabled={isPending}
								currentUrl={video.thumbnailUrl}
							/>
						</FieldGroup>
					</form>
				</DrawerInner>
				<DrawerFooter>
					<DrawerClose asChild>
						<Button variant="outline" disabled={isPending}>
							Cancel
						</Button>
					</DrawerClose>
					<form.Subscribe
						selector={(state) => [state.canSubmit, state.isDirty]}
						children={([canSubmit, isDirty]) => (
							<Button
								type="submit"
								form={`video-form-${video.id}`}
								disabled={
									!canSubmit ||
									(!isDirty && !thumbnail && thumbnailAt === undefined) ||
									isPending
								}
							>
								{isPending ? <Spinner /> : <SaveIcon />}
								Save Changes
							</Button>
						)}
					/>
				</DrawerFooter>
			</DrawerContent>
		</Drawer>
	);
}
