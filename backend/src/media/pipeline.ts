import { eq } from "drizzle-orm";
import { type LessonContext, summarizeTranscript } from "@/ai/summarize";
import { transcribeAudioChunk } from "@/ai/transcribe";
import { getAPI, getError, tryAPI } from "@/api/procedure";
import { schema } from "@/db";
import {
	byNumber,
	CHUNK_FILE,
	getMediaMeta,
	mediaStorage,
	normalizeMediaKey,
} from "@/media/config";
import { createSplitAudioJob, createToAudioJob } from "@/media/convert";
import { db } from "@/services";

export type TranscriptSegment = {
	text: string;
	startSecond: number;
	endSecond: number;
};

const POLL_MS = 5000;
const JOB_WAIT_MS = 10 * 60 * 1000;

async function waitFor(check: () => Promise<boolean>, label: string) {
	const deadline = Date.now() + JOB_WAIT_MS;
	while (Date.now() < deadline) {
		if (await check()) return;
		await new Promise((resolve) => setTimeout(resolve, POLL_MS));
	}
	throw getError("INTERNAL_SERVER_ERROR", `Timed out waiting for ${label}`);
}

// Previous summary plus the real lesson data, so the AI summary is grounded in the actual lesson.
export async function getSummaryContext(id: string, tag: string) {
	const slot = await tryAPI(
		tag,
		db.query.slot.findFirst({
			where: { id },
			columns: { summary: true },
			with: {
				lesson: {
					columns: { name: true, description: true, program: true, quiz: true },
				},
				student: { with: { user: { columns: { name: true } } } },
				teacher: { with: { user: { columns: { name: true } } } },
			},
		}),
	);

	const programId = slot?.lesson?.program;
	const program = programId
		? await getAPI(
				`${tag}-program`,
				db.query.program.findFirst({
					where: { id: programId },
					columns: { name: true },
				}),
				null,
			)
		: null;

	const lesson: LessonContext | undefined = slot?.lesson
		? {
				lessonName: slot.lesson.name,
				lessonDescription: slot.lesson.description,
				programName: program?.name,
				studentName: slot.student?.user?.name,
				teacherName: slot.teacher?.user?.name,
				quizQuestions: slot.lesson.quiz?.map((item) => item.question),
			}
		: undefined;

	return { previous: slot?.summary, lesson };
}

async function getMissingTranscripts(id: string, keys: string[]) {
	const missing: string[] = [];

	for (const key of keys) {
		const [, , number, filename] = normalizeMediaKey(key).split("/");
		const match = filename?.match(CHUNK_FILE);
		if (!number || !match?.[2]) continue;

		const transcript = await getMediaMeta(
			`${id}/transcript-chunks/${Number(number)}/${Number(match[2])}.json`,
		);
		if (!transcript) missing.push(key);
	}

	return missing;
}

export async function transcribeChunksForSlot({
	id,
	index,
	onlyMissing,
	chunk,
}: {
	id: string;
	index: number;
	onlyMissing?: boolean;
	chunk?: string;
}) {
	const keys = await getAPI(
		"aws-s3-list-audio-chunks",
		mediaStorage.getKeys(`${id}/audio-chunks/${index}/`),
		[],
	);

	const chunks = keys.filter(
		(key) => CHUNK_FILE.test(key) && (!chunk || key.endsWith(chunk)),
	);

	const pending = onlyMissing
		? await getMissingTranscripts(id, chunks)
		: chunks;

	// One chunk at a time: each chunk's audio is loaded into memory, so running
	// them all together ran the 512 MB Lambda out of memory. Nothing from the
	// audio is kept after a chunk finishes, only its (small) transcript result.
	const results: Awaited<ReturnType<typeof transcribeAudioChunk>>[] = [];
	let failed = 0;

	for (const key of pending) {
		try {
			results.push(
				await tryAPI("aws-transcribe-audio-chunk", transcribeAudioChunk(key)),
			);
		} catch {
			// tryAPI already logged it; keep going so every chunk gets one attempt.
			failed++;
		}
	}

	if (failed > 0)
		throw getError(
			"INTERNAL_SERVER_ERROR",
			`${failed} of ${pending.length} chunks failed to transcribe`,
		);

	return results;
}

export async function summarizeChunksForSlot({
	id,
	index,
}: {
	id: string;
	index: number;
}) {
	const keys = await getAPI(
		"aws-s3-list-transcript-chunks",
		mediaStorage.getKeys(`${id}/transcript-chunks/${index}/`),
		[],
	);
	keys.sort(byNumber);

	const transcripts = await Promise.all(
		keys.map((key) => mediaStorage.getItem<TranscriptSegment[]>(key)),
	);

	const transcript = transcripts
		.map((segments, idx) => {
			if (!segments?.length) return "";

			const lines = segments
				.map(
					(segment, line) =>
						`${line + 1}. UNKNOWN [${segment.startSecond}s-${segment.endSecond}s]: ${segment.text.trim()}`,
				)
				.join("\n");

			return `CHUNK ${idx + 1}\n${lines}`;
		})
		.filter(Boolean)
		.join("\n\n");

	if (!transcript)
		throw getError("NOT_FOUND", `Transcript chunks not found for ${id}`);

	const { previous, lesson } = await getSummaryContext(
		id,
		"db-media-summarize-chunks-previous-slot",
	);

	const summary = await tryAPI(
		"ai-summarize-transcript-chunks",
		summarizeTranscript(transcript, previous, lesson),
	);
	const outputKey = `${id}/summary/chunks.json`;

	await tryAPI(
		"aws-s3-save-summary-chunks",
		mediaStorage.setItem(outputKey, JSON.stringify(summary, null, 2)),
	);

	const videos = await getAPI(
		"aws-s3-list-videos",
		mediaStorage.getKeys(`${id}/videos/`),
		[],
	);

	if (videos.length === 1) {
		await tryAPI(
			"db-media-summarize-chunks-save-slot",
			db
				.update(schema.slot)
				.set({ summary })
				.where(eq(schema.slot.id, id)),
		);
	}

	return { outputKey, summary };
}

export async function summarizeAllForSlot({ id }: { id: string }) {
	const keys = await getAPI(
		"aws-s3-list-all-transcript-chunks",
		mediaStorage.getKeys(`${id}/transcript-chunks/`),
		[],
	);

	const items = keys
		.map((key) => {
			const [, , video, file] = normalizeMediaKey(key).split("/");
			const chunk = file?.match(/^(\d+)\.json$/)?.[1];
			if (!video || !chunk) return null;
			return { key, video: Number(video), chunk: Number(chunk) };
		})
		.filter((item) => item !== null)
		.sort((a, b) => a.video - b.video || a.chunk - b.chunk);

	const transcripts = await Promise.all(
		items.map(async (item) => ({
			...item,
			segments: await mediaStorage.getItem<TranscriptSegment[]>(item.key),
		})),
	);

	const transcript = transcripts
		.map(({ video, chunk, segments }) => {
			if (!segments?.length) return "";

			const lines = segments
				.map(
					(segment, line) =>
						`${line + 1}. UNKNOWN [${segment.startSecond}s-${segment.endSecond}s]: ${segment.text.trim()}`,
				)
				.join("\n");

			return `VIDEO ${video} CHUNK ${chunk}\n${lines}`;
		})
		.filter(Boolean)
		.join("\n\n");

	if (!transcript)
		throw getError("NOT_FOUND", `Transcript chunks not found for ${id}`);

	const { previous, lesson } = await getSummaryContext(
		id,
		"db-media-summarize-all-previous-slot",
	);

	const summary = await tryAPI(
		"ai-summarize-transcript-all",
		summarizeTranscript(transcript, previous, lesson),
	);

	await tryAPI(
		"db-media-summarize-all-save-slot",
		db.update(schema.slot).set({ summary }).where(eq(schema.slot.id, id)),
	);

	return { summary };
}

export async function runMediaPipelineForSlot({
	id,
	index,
	reset,
	onStep,
}: {
	id: string;
	index: number;
	reset?: boolean;
	onStep?: (step: string) => void;
}) {
	const audioKey = `${id}/audios/${index}.mp3`;
	const audioChunksPrefix = `${id}/audio-chunks/${index}/`;
	const transcriptChunksPrefix = `${id}/transcript-chunks/${index}/`;

	if (reset) {
		onStep?.("cleanup");
		const [audioChunkKeys, transcriptChunkKeys] = await Promise.all([
			getAPI("aws-s3-list-audio-chunks", mediaStorage.getKeys(audioChunksPrefix), []),
			getAPI(
				"aws-s3-list-transcript-chunks",
				mediaStorage.getKeys(transcriptChunksPrefix),
				[],
			),
		]);
		await Promise.all([
			mediaStorage.removeItem(audioKey),
			...audioChunkKeys.map((key) => mediaStorage.removeItem(key)),
			...transcriptChunkKeys.map((key) => mediaStorage.removeItem(key)),
		]);
	}

	if (!(await getMediaMeta(audioKey))) {
		onStep?.("audio conversion");
		await tryAPI(
			"aws-mediaconvert-video-to-audio",
			createToAudioJob({ id, index }),
		);
		await waitFor(
			async () => !!(await getMediaMeta(audioKey)),
			"audio conversion",
		);
	}

	const hasChunks = async () => {
		const keys = await getAPI(
			"aws-s3-list-audio-chunks",
			mediaStorage.getKeys(audioChunksPrefix),
			[],
		);
		return keys.some((key) => CHUNK_FILE.test(key));
	};

	if (!(await hasChunks())) {
		onStep?.("audio split");
		await tryAPI(
			"aws-mediaconvert-split-audio",
			createSplitAudioJob({ id, index }),
		);
		await waitFor(hasChunks, "audio split");
	}

	onStep?.("transcription");
	await transcribeChunksForSlot({ id, index });

	onStep?.("summarization");
	return summarizeChunksForSlot({ id, index });
}
