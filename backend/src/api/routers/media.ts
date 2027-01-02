import { eq } from "drizzle-orm";
import z from "zod";
import { type LessonContext, summarizeTranscript } from "@/ai/summarize";
import { transcribeAudio, transcribeAudioChunk } from "@/ai/transcribe";
import { notifySlotSummary } from "@/chat/notify";
import {
	buildSimpleSummaryMessage,
	SummaryTemplate,
} from "@/chat/template/summary";
import { meetingSummarySchema } from "@/config/summary";
import { schema } from "@/db";
import { invokeMediaPipeline } from "@/event/pipeline";
import {
	byNumber,
	CHUNK_FILE,
	CHUNK_LENGTH_SECONDS,
	getMediaArtifact,
	getMediaDownloadURL,
	getMediaMeta,
	getMediaViewURL,
	isAllowedAssetPath,
	listMediaFiles,
	mediaKey,
	mediaStorage,
	normalizeMediaKey,
	toMediaPath,
} from "@/media/config";
import { createSplitAudioJob, createToAudioJob } from "@/media/convert";
import {
	getSummaryContext,
	summarizeAllForSlot,
	summarizeChunksForSlot,
	type TranscriptSegment,
	transcribeChunksForSlot,
} from "@/media/pipeline";
import { db } from "@/services";
import { appOrigin } from "@/utils/app-url";
import { MapRole } from "@/utils/role";
import { getAPI, getError, getRolesProcedure, tryAPI } from "../procedure";

const videoIndex = z.number().int().min(0).default(0);

// Same summary text for the PDF template and the link template.
async function getSummaryMessage(
	slot: {
		lessonId: string;
		startTime: Date;
		lessonName?: string;
		programId?: string | null;
		mentor?: string;
	},
	studentName: string,
	reportLink?: string,
) {
	const programId = slot.programId;
	const program = programId
		? await getAPI(
				"db-media-summary-message-program",
				db.query.program.findFirst({
					where: { id: programId },
					columns: { lessons: true },
				}),
				null,
			)
		: null;

	const lessonIds = program?.lessons ?? [];
	const lessonIndex = lessonIds.indexOf(slot.lessonId);
	const nextLessonId =
		lessonIndex >= 0 ? lessonIds[lessonIndex + 1] : undefined;

	const nextLesson = nextLessonId
		? await getAPI(
				"db-media-summary-message-next-lesson",
				db.query.lesson.findFirst({
					where: { id: nextLessonId },
					columns: { name: true },
				}),
				null,
			)
		: null;

	return buildSimpleSummaryMessage({
		name: studentName,
		sessionNumber: lessonIndex >= 0 ? lessonIndex + 1 : undefined,
		totalSessions: lessonIds.length || undefined,
		topic: slot.lessonName ?? "Session",
		startTime: slot.startTime,
		mentor: slot.mentor ?? "Your mentor",
		nextTopic: nextLesson?.name,
		reportLink,
	});
}

const SummaryRecipientZod = z
	.enum(["student", "scheduler", "teacher"])
	.default("student");

type SummaryRecipient = z.infer<typeof SummaryRecipientZod>;

const RECIPIENT_LABELS: Record<SummaryRecipient, string> = {
	student: "Student",
	scheduler: "Scheduler",
	teacher: "Teacher",
};

async function prepareSummarySend({
	id,
	source,
	recipient,
	role,
	userId,
	reqUrl,
	withLink,
}: {
	id: string;
	source?: "main" | "chunks";
	recipient: SummaryRecipient;
	role: "admin" | "scheduler";
	userId: string;
	reqUrl: string;
	withLink: boolean;
}) {
	const slot = await tryAPI(
		"db-media-send-summary-slot",
		db.query.slot.findFirst({
			where: MapRole(role, {
				admin: { id },
				scheduler: { id, schedulerId: userId },
			}),
			with: {
				lesson: { columns: { name: true, program: true } },
				teacher: {
					with: { user: { columns: { name: true, phoneNumber: true } } },
				},
				student: {
					with: { user: { columns: { name: true, phoneNumber: true } } },
				},
				scheduler: {
					with: { user: { columns: { name: true, phoneNumber: true } } },
				},
			},
		}),
	);

	if (!slot) throw getError("NOT_FOUND", "Session not found");

	const isChunks = source === "chunks";
	const summaryMeta = await getMediaMeta(
		`${id}/summary/${isChunks ? "chunks" : "main"}.json`,
	);
	if (!summaryMeta) throw getError("NOT_FOUND", "Summary not generated yet");

	const targetMap = {
		student: slot.student?.user,
		scheduler: slot.scheduler?.user,
		teacher: slot.teacher?.user,
	} as const;
	const target = targetMap[recipient];
	const label = RECIPIENT_LABELS[recipient];

	if (!target) throw getError("NOT_FOUND", `${label} not found`);
	if (!target.phoneNumber) {
		throw getError("BAD_REQUEST", `${label} has no phone number`);
	}

	const studentName = slot.student?.user?.name ?? target.name;
	const link = appOrigin(
		reqUrl,
		withLink
			? `/analytics/slots/${id}`
			: `/analytics/slots/${id}?v=${Date.now()}`,
	);
	const message = await getSummaryMessage(
		{
			lessonId: slot.lessonId,
			startTime: slot.startTime,
			lessonName: slot.lesson?.name,
			programId: slot.lesson?.program,
			mentor: slot.teacher?.user?.name,
		},
		studentName,
		withLink ? link : undefined,
	);

	return {
		link,
		message,
		phoneNumber: target.phoneNumber,
		fileName: `${studentName} - Session Summary.pdf`,
	};
}

export const mediaRouter = {
	jobs: {
		toAudio: getRolesProcedure(["admin", "scheduler"])
			.input(z.object({ id: z.string().min(1), index: videoIndex }))
			.handler(({ input }) =>
				tryAPI(
					"aws-mediaconvert-video-to-audio",
					createToAudioJob({ id: input.id, index: input.index }),
				),
			),

		splitAudio: getRolesProcedure(["admin", "scheduler"])
			.input(z.object({ id: z.string().min(1), index: videoIndex }))
			.handler(({ input }) =>
				tryAPI(
					"aws-mediaconvert-split-audio",
					createSplitAudioJob({ id: input.id, index: input.index }),
				),
			),
	},

	video: getRolesProcedure(["admin", "scheduler", "qa_auditor"])
		.input(z.object({ id: z.string().min(1), index: videoIndex }))
		.handler(async ({ input }) => {
			const key = `${input.id}/videos/${input.index}.mp4`;
			const meta = await getMediaMeta(key);
			if (!meta) throw getError("NOT_FOUND", `Video not found for ${input.id}`);

			return {
				url: await tryAPI("aws-s3-presign-video", getMediaDownloadURL(key)),
				size: meta.size ?? null,
			};
		}),

	audio: getRolesProcedure(["admin", "scheduler", "qa_auditor"])
		.input(z.object({ id: z.string().min(1), index: videoIndex }))
		.handler(async ({ input }) => {
			const key = `${input.id}/audios/${input.index}.mp3`;
			const meta = await getMediaMeta(key);
			if (!meta) throw getError("NOT_FOUND", `Audio not found for ${input.id}`);

			return {
				url: await tryAPI("aws-s3-presign-audio", getMediaDownloadURL(key)),
				size: meta.size ?? null,
			};
		}),

	chunks: {
		list: getRolesProcedure(["admin", "scheduler", "qa_auditor"])
			.input(z.object({ id: z.string().min(1), index: videoIndex }))
			.handler(async ({ input }) => {
				const keys = await getAPI(
					"aws-s3-list-audio-chunks",
					mediaStorage.getKeys(`${input.id}/audio-chunks/${input.index}/`),
					[],
				);

				return Promise.all(keys.map((key) => getMediaMeta(key)));
			}),
	},

	meta: getRolesProcedure(["admin", "scheduler", "qa_auditor"])
		.input(z.object({ id: z.string().min(1), index: videoIndex }))
		.handler(async ({ input }) => {
			const { id, index: n } = input;

			const [chunkKeys, transcriptChunkKeys] = await Promise.all([
				getAPI(
					"aws-s3-list-audio-chunks",
					mediaStorage.getKeys(`${id}/audio-chunks/${n}/`),
					[],
				),
				getAPI(
					"aws-s3-list-transcript-chunks",
					mediaStorage.getKeys(`${id}/transcript-chunks/${n}/`),
					[],
				),
			]);

			const [video, audio, transcript, summary, chunkSummary] =
				await Promise.all([
					getMediaArtifact(id, `videos/${n}.mp4`),
					getMediaArtifact(id, `audios/${n}.mp3`),
					getMediaArtifact(id, `transcript-single/${n}.json`),
					getMediaArtifact(id, "summary/main.json"),
					getMediaArtifact(id, "summary/chunks.json"),
				]);

			const chunkPaths = chunkKeys
				.map((key) => toMediaPath(id, key))
				.filter((path) => CHUNK_FILE.test(path));

			const transcriptChunkPaths = transcriptChunkKeys.map((key) =>
				toMediaPath(id, key),
			);

			const chunks = await Promise.all(
				chunkPaths.map(async (path) => {
					const number = path.match(CHUNK_FILE)?.[2] ?? null;
					const transcriptPath = number
						? `transcript-chunks/${n}/${Number(number)}.json`
						: null;
					if (
						!transcriptPath ||
						!transcriptChunkPaths.includes(transcriptPath)
					) {
						return { path, number, transcript: null };
					}

					return {
						path,
						number,
						transcript: { path: transcriptPath },
					};
				}),
			);

			return { video, audio, transcript, summary, chunkSummary, chunks };
		}),

	download: getRolesProcedure(["admin", "scheduler", "qa_auditor"])
		.input(
			z.object({
				id: z.string().min(1),
				path: z.string().min(1),
				inline: z.boolean().optional(),
			}),
		)
		.handler(async ({ input }) => {
			if (!isAllowedAssetPath(input.path))
				throw getError(
					"INPUT_VALIDATION",
					`Unknown media asset path for ${input.id}: ${input.path}`,
				);
			const key = `${input.id}/${input.path}`;
			const meta = await getMediaMeta(key);
			if (!meta)
				throw getError("NOT_FOUND", `Media asset not found: ${input.path}`);

			const url = await tryAPI(
				"aws-s3-presign-download",
				input.inline
					? getMediaViewURL(key)
					: getMediaDownloadURL(key, undefined, key.split("/").pop()),
			);
			if (!url)
				throw getError(
					"INTERNAL_SERVER_ERROR",
					"Failed to presign download URL",
				);

			return {
				url,
				name: key.split("/").pop() ?? input.path,
			};
		}),

	delete: getRolesProcedure(["admin", "scheduler"])
		.input(z.object({ id: z.string().min(1), path: z.string().min(1) }))
		.handler(async ({ input }) => {
			if (!isAllowedAssetPath(input.path))
				throw getError(
					"INPUT_VALIDATION",
					`Unknown media asset path for ${input.id}: ${input.path}`,
				);

			const key = `${input.id}/${input.path}`;
			const meta = await getMediaMeta(key);
			if (!meta)
				throw getError("NOT_FOUND", `Media asset not found: ${input.path}`);

			await tryAPI("aws-s3-delete-media", mediaStorage.removeItem(key));

			return { path: input.path };
		}),

	summarize: getRolesProcedure(["admin", "scheduler"])
		.input(z.object({ id: z.string().min(1), index: videoIndex }))
		.handler(async ({ input }) => {
			const inputKey = `${input.id}/transcript-single/${input.index}.json`;
			const segments =
				await mediaStorage.getItem<TranscriptSegment[]>(inputKey);
			if (!segments)
				throw getError("NOT_FOUND", `Transcript not found for ${input.id}`);

			const transcript = segments
				.map(
					(segment, index) =>
						`${index + 1}. UNKNOWN [${segment.startSecond}s-${segment.endSecond}s]: ${segment.text.trim()}`,
				)
				.join("\n");

			const { previous, lesson } = await getSummaryContext(
				input.id,
				"db-media-summarize-previous-slot",
			);

			const summary = await tryAPI(
				"ai-summarize-transcript",
				summarizeTranscript(transcript, previous, lesson),
			);
			const outputKey = `${input.id}/summary/main.json`;

			await tryAPI(
				"aws-s3-save-summary",
				mediaStorage.setItem(outputKey, JSON.stringify(summary, null, 2)),
			);

			await tryAPI(
				"db-media-summarize-save-slot",
				db
					.update(schema.slot)
					.set({ summary })
					.where(eq(schema.slot.id, input.id)),
			);

			return { outputKey, summary };
		}),

	summarizeChunks: getRolesProcedure(["admin", "scheduler"])
		.input(z.object({ id: z.string().min(1), index: videoIndex }))
		.handler(({ input }) => summarizeChunksForSlot(input)),

	getSummary: getRolesProcedure(["admin", "scheduler", "qa_auditor"])
		.input(
			z.object({
				id: z.string().min(1),
				path: z
					.enum(["summary/main.json", "summary/chunks.json"])
					.default("summary/chunks.json"),
			}),
		)
		.handler(async ({ input }) => {
			const key = `${input.id}/${input.path}`;
			const summary = await tryAPI(
				"aws-s3-get-summary",
				mediaStorage.getItem<unknown>(key),
			);
			if (!summary)
				throw getError("NOT_FOUND", `Summary not found: ${input.path}`);

			return { path: input.path, summary };
		}),

	saveSummary: getRolesProcedure(["admin", "scheduler"])
		.input(
			z.object({
				id: z.string().min(1),
				path: z
					.enum(["summary/main.json", "summary/chunks.json"])
					.default("summary/chunks.json"),
				summary: meetingSummarySchema,
			}),
		)
		.handler(async ({ input }) => {
			if (
				input.summary.participation.studentMeaningfulAnswerCount >
				input.summary.participation.teacherQuestionCount
			) {
				throw getError(
					"INPUT_VALIDATION",
					"Student meaningful answer count cannot exceed teacher question count",
				);
			}

			const key = `${input.id}/${input.path}`;

			await tryAPI(
				"aws-s3-save-summary-edit",
				mediaStorage.setItem(key, JSON.stringify(input.summary, null, 2)),
			);

			const videos =
				input.path === "summary/chunks.json"
					? await getAPI(
							"aws-s3-list-videos",
							mediaStorage.getKeys(`${input.id}/videos/`),
							[],
						)
					: [];

			if (input.path === "summary/main.json" || videos.length === 1) {
				await tryAPI(
					"db-media-save-summary-slot",
					db
						.update(schema.slot)
						.set({ summary: input.summary })
						.where(eq(schema.slot.id, input.id)),
				);
			}

			return { path: input.path, summary: input.summary };
		}),

	summarizeAll: getRolesProcedure(["admin", "scheduler"])
		.input(z.object({ id: z.string().min(1) }))
		.handler(({ input }) => summarizeAllForSlot(input)),

	lambda: {
		runAll: getRolesProcedure(["admin", "scheduler"])
			.input(z.object({ id: z.string().min(1), index: videoIndex }))
			.handler(async ({ input }) => {
				await tryAPI(
					"aws-lambda-invoke-media-run-all",
					invokeMediaPipeline({ type: "media-run-all", ...input }),
				);
				return { queued: true };
			}),

		transcribeAudioChunks: getRolesProcedure(["admin", "scheduler"])
			.input(
				z.object({
					id: z.string().min(1),
					index: videoIndex,
					onlyMissing: z.boolean().optional(),
					chunk: z.string().optional(),
				}),
			)
			.handler(async ({ input }) => {
				await tryAPI(
					"aws-lambda-invoke-media-transcribe-chunks",
					invokeMediaPipeline({ type: "media-transcribe-chunks", ...input }),
				);
				return { queued: true };
			}),

		summarizeChunks: getRolesProcedure(["admin", "scheduler"])
			.input(z.object({ id: z.string().min(1), index: videoIndex }))
			.handler(async ({ input }) => {
				await tryAPI(
					"aws-lambda-invoke-media-summarize-chunks",
					invokeMediaPipeline({ type: "media-summarize-chunks", ...input }),
				);
				return { queued: true };
			}),

		summarizeAll: getRolesProcedure(["admin", "scheduler"])
			.input(z.object({ id: z.string().min(1) }))
			.handler(async ({ input }) => {
				await tryAPI(
					"aws-lambda-invoke-media-summarize-all",
					invokeMediaPipeline({ type: "media-summarize-all", ...input }),
				);
				return { queued: true };
			}),
	},

	sendSummary: getRolesProcedure(["admin", "scheduler"])
		.input(
			z.object({
				id: z.string().min(1),
				source: z.enum(["main", "chunks"]).optional(),
				recipient: SummaryRecipientZod,
			}),
		)
		.handler(async ({ input, context }) => {
			const { link, message, phoneNumber } = await prepareSummarySend({
				id: input.id,
				source: input.source,
				recipient: input.recipient,
				role: context.role,
				userId: context.user.id,
				reqUrl: context.req.url,
				withLink: true,
			});

			await notifySlotSummary({ phoneNumber, message });

			return { link };
		}),

	sendSummaryPdf: getRolesProcedure(["admin", "scheduler"])
		.input(
			z.object({
				id: z.string().min(1),
				source: z.enum(["main", "chunks"]).optional(),
				recipient: SummaryRecipientZod,
			}),
		)
		.handler(async ({ input, context }) => {
			const { link, message, phoneNumber, fileName } = await prepareSummarySend(
				{
					id: input.id,
					source: input.source,
					recipient: input.recipient,
					role: context.role,
					userId: context.user.id,
					reqUrl: context.req.url,
					withLink: false,
				},
			);

			await tryAPI(
				"whatsapp-send-summary-pdf",
				SummaryTemplate(
					phoneNumber.replace(/\D/g, ""),
					{ link, fileName },
					message,
				),
			);

			return { link };
		}),

	summarizeRaw: getRolesProcedure(["admin", "scheduler"])
		.input(z.object({ text: z.string().min(1) }))
		.handler(({ input }) =>
			tryAPI("ai-summarize-raw", summarizeTranscript(input.text)),
		),

	transcribeAudio: getRolesProcedure(["admin", "scheduler"])
		.input(z.object({ id: z.string().min(1), index: videoIndex }))
		.handler(({ input }) =>
			tryAPI(
				"aws-transcribe-audio",
				transcribeAudio(`${input.id}/audios/${input.index}.mp3`),
			),
		),

	transcribeAudioChunk: getRolesProcedure(["admin", "scheduler"])
		.input(
			z.object({
				id: z.string().min(1),
				path: z.string().min(1),
			}),
		)
		.handler(({ input }) => {
			const chunkPath = normalizeMediaKey(input.path);
			if (!/^audio-chunks\/\d+\/\d+_audio_\d+\.aac$/.test(chunkPath)) {
				throw getError(
					"INPUT_VALIDATION",
					`Expected audio-chunks/<index>/<index>_audio_<number>.aac, received: ${input.path}`,
				);
			}

			return tryAPI(
				"aws-transcribe-audio-chunk",
				transcribeAudioChunk(`${input.id}/${chunkPath}`),
			);
		}),

	transcribeAudioChunks: getRolesProcedure(["admin", "scheduler"])
		.input(
			z.object({
				id: z.string().min(1),
				index: videoIndex,
				onlyMissing: z.boolean().optional(),
				chunk: z.string().optional(),
			}),
		)
		.handler(({ input }) => transcribeChunksForSlot(input)),

	deleteChunks: getRolesProcedure(["admin", "scheduler"])
		.input(
			z.object({
				id: z.string().min(1),
				index: videoIndex,
				target: z.enum(["audio", "transcripts"]),
			}),
		)
		.handler(async ({ input }) => {
			const folder =
				input.target === "audio" ? "audio-chunks" : "transcript-chunks";

			const keys = await getAPI(
				"aws-s3-list-chunk-files",
				mediaStorage.getKeys(`${input.id}/${folder}/${input.index}/`),
				[],
			);

			await tryAPI(
				"aws-s3-delete-chunk-files",
				Promise.all(keys.map((key) => mediaStorage.removeItem(key))),
			);

			return { index: input.index, deleted: keys.length };
		}),

	mergeChunks: getRolesProcedure(["admin", "scheduler"])
		.input(z.object({ id: z.string().min(1), index: videoIndex }))
		.handler(async ({ input }) => {
			const keys = await getAPI(
				"aws-s3-list-transcript-chunks",
				mediaStorage.getKeys(`${input.id}/transcript-chunks/${input.index}/`),
				[],
			);
			keys.sort(byNumber);

			if (keys.length === 0)
				throw getError(
					"NOT_FOUND",
					`Transcript chunks not found for ${input.id}/${input.index}`,
				);

			const chunks = await Promise.all(
				keys.map((key) => mediaStorage.getItem<TranscriptSegment[]>(key)),
			);

			const segments = chunks.flatMap((chunk, position) =>
				(chunk ?? []).map((segment) => ({
					...segment,
					startSecond: segment.startSecond + position * CHUNK_LENGTH_SECONDS,
					endSecond: segment.endSecond + position * CHUNK_LENGTH_SECONDS,
				})),
			);

			const outputKey = mediaKey(input.id, `transcript/${input.index}.json`);

			await tryAPI(
				"aws-s3-save-merged-transcript",
				mediaStorage.setItem(outputKey, JSON.stringify(segments, null, 2)),
			);

			return { outputKey, segments };
		}),

	library: {
		list: getRolesProcedure(["admin", "scheduler", "qa_auditor"]).handler(
			async () => {
				const keys = await getAPI(
					"aws-s3-list-media-library-keys",
					mediaStorage.getKeys(),
					[],
				);

				const grouped = new Map<string, string[]>();
				for (const raw of keys) {
					const key = normalizeMediaKey(raw);
					const slotId = key.split("/")[0];
					if (!slotId || key === slotId) continue;

					grouped.set(slotId, [...(grouped.get(slotId) ?? []), key]);
				}

				return [...grouped].map(([slotId, files]) => ({ slotId, files }));
			},
		),

		files: getRolesProcedure(["admin", "scheduler", "qa_auditor"])
			.input(z.object({ id: z.string().min(1) }))
			.handler(async ({ input }) => {
				const keys = await getAPI(
					"aws-s3-list-media-library-files",
					listMediaFiles(input.id),
					[],
				);

				return keys.map(normalizeMediaKey);
			}),

		studentStatus: getRolesProcedure(["admin", "scheduler", "qa_auditor"])
			.input(z.object({ id: z.string().min(1) }))
			.handler(async ({ input }) => {
				const slots = await getAPI(
					"db-media-library-student-status-slots",
					db.query.slot.findMany({
						where: { studentId: input.id },
						columns: { id: true, summary: true },
					}),
					[],
				);

				return Promise.all(
					slots.map(async (slot) => {
						const keys = await getAPI(
							"aws-s3-list-student-status-files",
							listMediaFiles(slot.id),
							[],
						);
						const paths = keys.map((key) =>
							toMediaPath(slot.id, normalizeMediaKey(key)),
						);
						const has = (folder: string) =>
							paths.some((path) => path.startsWith(`${folder}/`));

						const stage = has("summary")
							? "summarized"
							: has("transcript-chunks") ||
									has("transcript-single") ||
									has("transcript")
								? "transcribed"
								: has("audio-chunks")
									? "chunked"
									: has("audios")
										? "audio"
										: has("videos")
											? "video"
											: "none";

						return { slotId: slot.id, stage, hasReport: !!slot.summary };
					}),
				);
			}),

		deleteSlot: getRolesProcedure(["admin", "scheduler"])
			.input(z.object({ id: z.string().min(1) }))
			.handler(async ({ input }) => {
				const keys = await getAPI(
					"aws-s3-list-slot-files",
					mediaStorage.getKeys(input.id),
					[],
				);
				if (keys.length === 0)
					throw getError("NOT_FOUND", `No files found for ${input.id}`);

				await tryAPI(
					"aws-s3-delete-slot-files",
					Promise.all(keys.map((key) => mediaStorage.removeItem(key))),
				);

				return { id: input.id, deleted: keys.length };
			}),

		delete: getRolesProcedure(["admin", "scheduler"])
			.input(
				z.object({
					key: z
						.string()
						.min(1)
						.refine((key) => key.includes("/") && !key.includes(".."), {
							message: "Key must be <slotId>/<file>",
						}),
				}),
			)
			.handler(async ({ input }) => {
				const meta = await getMediaMeta(input.key);
				if (!meta) throw getError("NOT_FOUND", `File not found: ${input.key}`);

				await tryAPI(
					"aws-s3-delete-library-file",
					mediaStorage.removeItem(input.key),
				);

				return { key: input.key };
			}),

		download: getRolesProcedure(["admin", "scheduler", "qa_auditor"])
			.input(
				z.object({
					key: z
						.string()
						.min(1)
						.refine((key) => key.includes("/") && !key.includes(".."), {
							message: "Key must be <slotId>/<file>",
						}),
					inline: z.boolean().optional(),
				}),
			)
			.handler(async ({ input }) => {
				const meta = await getMediaMeta(input.key);
				if (!meta) throw getError("NOT_FOUND", `File not found: ${input.key}`);

				const url = await tryAPI(
					"aws-s3-presign-library-download",
					input.inline
						? getMediaViewURL(input.key)
						: getMediaDownloadURL(
								input.key,
								undefined,
								input.key.split("/").pop(),
							),
				);
				if (!url)
					throw getError(
						"INTERNAL_SERVER_ERROR",
						"Failed to presign download URL",
					);

				return {
					url,
					name: input.key.split("/").pop() ?? input.key,
				};
			}),
	},
};
