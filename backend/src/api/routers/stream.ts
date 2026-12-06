import z from "zod";
import { getAPI, getError, getRolesProcedure, tryAPI } from "@/api/procedure";
import {
	createCourseVideoUploadURL,
	deleteCourseVideoFile,
	getCourseVideoDownloadURL,
	getCourseVideoMeta,
	listCourseVideoFiles,
	listCourseVideos,
} from "@/stream/bucket";
import {
	COURSE_VIDEO_THUMBNAIL_AT_META,
	CourseVideoThumbnailAtZod,
	CourseVideoThumbnailContentTypeZod,
	courseVideoFilePathSchema,
} from "@/stream/config";
import { createCourseVideoFrameCaptureJob } from "@/stream/convert";
import { syncCourseVideoDuration } from "@/stream/duration";
import {
	COURSE_VIDEO_MANIFEST_PATH,
	COURSE_VIDEO_PREVIEW_PATH,
	COURSE_VIDEO_SOURCE_PATH,
	courseVideoKey,
	courseVideoSourceKey,
	courseVideoThumbnailKey,
	getCourseVideoFileUrl,
} from "@/stream/paths";
import { createStreamToken } from "@/stream/token";

const videoId = z
	.string()
	.min(1)
	.regex(/^[A-Za-z0-9_-]+$/);

const editorRoles = ["admin", "scheduler"] as const;

export const streamRouter = {
	list: getRolesProcedure(["admin", "scheduler", "qa_auditor"]).handler(
		async () =>
			getAPI("aws-s3-list-course-video-library", listCourseVideos(), []),
	),

	files: getRolesProcedure(["admin", "scheduler", "qa_auditor"])
		.input(z.object({ videoId }))
		.handler(async ({ input }) =>
			getAPI(
				"aws-s3-list-course-video-library-files",
				listCourseVideoFiles(input.videoId),
				[],
			),
		),

	playUrl: getRolesProcedure(["admin", "scheduler", "qa_auditor"])
		.input(
			z.object({
				videoId,
				path: courseVideoFilePathSchema.optional(),
			}),
		)
		.handler(async ({ input, context }) => {
			const token = await createStreamToken({
				kind: "admin",
				studentId: context.user.id,
				videoId: input.videoId,
			});

			return {
				sourceUrl: getCourseVideoFileUrl(
					input.videoId,
					COURSE_VIDEO_SOURCE_PATH,
					token,
				),
				manifestUrl: getCourseVideoFileUrl(
					input.videoId,
					COURSE_VIDEO_MANIFEST_PATH,
					token,
				),
				previewUrl: getCourseVideoFileUrl(
					input.videoId,
					COURSE_VIDEO_PREVIEW_PATH,
					token,
				),
				url: input.path
					? getCourseVideoFileUrl(input.videoId, input.path, token)
					: null,
			};
		}),

	uploadUrl: getRolesProcedure(editorRoles)
		.input(
			z.object({
				videoId,
				contentType: z.literal("video/mp4"),
				thumbnailAt: CourseVideoThumbnailAtZod.optional(),
			}),
		)
		.handler(async ({ input }) => {
			const key = courseVideoSourceKey(input.videoId);

			return {
				key,
				url: await tryAPI(
					"aws-s3-presign-course-video-upload",
					createCourseVideoUploadURL({
						key,
						contentType: input.contentType,
						metadata:
							input.thumbnailAt === undefined
								? undefined
								: {
										[COURSE_VIDEO_THUMBNAIL_AT_META]: String(input.thumbnailAt),
									},
					}),
				),
			};
		}),

	thumbnailUploadUrl: getRolesProcedure(editorRoles)
		.input(
			z.object({
				videoId,
				contentType: CourseVideoThumbnailContentTypeZod,
			}),
		)
		.handler(async ({ input }) => {
			const key = courseVideoThumbnailKey(input.videoId);

			return {
				key,
				url: await tryAPI(
					"aws-s3-presign-course-video-thumbnail-upload",
					createCourseVideoUploadURL({
						key,
						contentType: input.contentType,
					}),
				),
			};
		}),

	/** Capture a frame from an already uploaded source as the thumbnail. */
	captureThumbnail: getRolesProcedure(editorRoles)
		.input(z.object({ videoId, thumbnailAt: CourseVideoThumbnailAtZod }))
		.handler(async ({ input }) => {
			const sourceKey = courseVideoSourceKey(input.videoId);
			const source = await getAPI(
				"aws-s3-course-video-source-meta",
				getCourseVideoMeta(sourceKey),
				null,
			);
			if (!source) {
				throw getError("NOT_FOUND", "Course video source not uploaded yet");
			}

			return tryAPI(
				"aws-mediaconvert-course-video-frame-capture",
				createCourseVideoFrameCaptureJob({
					videoId: input.videoId,
					sourceKey,
					seconds: input.thumbnailAt,
				}),
			);
		}),

	/** Re-read the source MP4 length from S3 and save it on the video (same job the upload event runs). */
	syncDuration: getRolesProcedure(editorRoles)
		.input(z.object({ videoId }))
		.handler(async ({ input }) => {
			const source = await getAPI(
				"aws-s3-course-video-source-meta",
				getCourseVideoMeta(courseVideoSourceKey(input.videoId)),
				null,
			);
			if (!source) {
				throw getError("NOT_FOUND", "Course video source not uploaded yet");
			}

			const duration = await tryAPI(
				"aws-s3-course-video-sync-duration",
				syncCourseVideoDuration(input.videoId),
			);
			if (duration === null) {
				throw getError("UNPROCESSABLE_CONTENT", "Could not read video length");
			}

			return { duration };
		}),

	downloadUrl: getRolesProcedure(editorRoles)
		.input(z.object({ videoId, path: courseVideoFilePathSchema }))
		.handler(async ({ input }) => {
			const key = courseVideoKey(input.videoId, input.path);
			const meta = await getAPI(
				"aws-s3-course-video-file-meta",
				getCourseVideoMeta(key),
				null,
			);

			if (!meta) {
				throw getError(
					"NOT_FOUND",
					`Course video file not found: ${input.path}`,
				);
			}

			return {
				url: await tryAPI(
					"aws-s3-presign-course-video-download",
					getCourseVideoDownloadURL(key),
				),
			};
		}),

	delete: getRolesProcedure(editorRoles)
		.input(z.object({ videoId, path: courseVideoFilePathSchema }))
		.handler(async ({ input }) => {
			await tryAPI(
				"aws-s3-delete-course-video-file",
				deleteCourseVideoFile(courseVideoKey(input.videoId, input.path)),
			);

			return { success: true };
		}),
};
