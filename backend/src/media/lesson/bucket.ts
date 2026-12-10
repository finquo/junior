import {
	DeleteObjectCommand,
	GetObjectCommand,
	HeadObjectCommand,
	ListObjectsV2Command,
	PutObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { bucket } from "@/aws/bucket";
import { MEDIA_BUCKET } from "@/aws/config";
import { isNotFound } from "@/stream/bucket";
import {
	getLessonFileTypes,
	LESSON_FILES,
	type LessonFileKind,
	LessonFileKindZod,
} from "./config";
import { LESSON_ROOT_PREFIX, lessonFileKey } from "./paths";

/** Presigned PUT so the browser uploads straight to `lesson/<id>/<kind>`. */
export function createLessonFileUploadURL({
	lessonId,
	kind,
	contentType,
	size,
	expiresIn = 600,
}: {
	lessonId: string;
	kind: LessonFileKind;
	contentType: string;
	size: number;
	expiresIn?: number;
}) {
	return getSignedUrl(
		bucket,
		new PutObjectCommand({
			Bucket: MEDIA_BUCKET,
			Key: lessonFileKey(lessonId, kind),
			ContentType: contentType,
			ContentLength: size,
		}),
		{ expiresIn },
	);
}

/**
 * Presigned links, or `null` when nothing was uploaded. `url` downloads;
 * `viewUrl` shows in the browser, which only PDFs can.
 */
export async function getLessonFileURLs({
	lessonId,
	lessonName,
	kind,
	expiresIn = 3600,
}: {
	lessonId: string;
	lessonName: string;
	kind: LessonFileKind;
	expiresIn?: number;
}) {
	const Key = lessonFileKey(lessonId, kind);

	try {
		const head = await bucket.send(
			new HeadObjectCommand({ Bucket: MEDIA_BUCKET, Key }),
		);
		const extension =
			Object.entries(getLessonFileTypes(kind)).find(
				([, type]) => type === head.ContentType,
			)?.[0] ?? "";
		const fileName = `${lessonName} - ${LESSON_FILES[kind].label}${extension}`;

		const sign = (disposition: "attachment" | "inline") =>
			getSignedUrl(
				bucket,
				new GetObjectCommand({
					Bucket: MEDIA_BUCKET,
					Key,
					ResponseContentDisposition: `${disposition}; filename*=UTF-8''${encodeURIComponent(fileName)}`,
				}),
				{ expiresIn },
			);

		return {
			url: await sign("attachment"),
			viewUrl: extension === ".pdf" ? await sign("inline") : null,
		};
	} catch (error) {
		if (isNotFound(error)) return null;
		throw error;
	}
}

/** Which files each lesson has, from one listing instead of a HEAD per row. */
export async function listLessonFiles() {
	const files: Record<string, LessonFileKind[]> = {};
	let token: string | undefined;

	do {
		const res = await bucket.send(
			new ListObjectsV2Command({
				Bucket: MEDIA_BUCKET,
				Prefix: LESSON_ROOT_PREFIX,
				ContinuationToken: token,
			}),
		);

		for (const item of res.Contents ?? []) {
			const [lessonId, name] =
				item.Key?.slice(LESSON_ROOT_PREFIX.length).split("/") ?? [];
			const kind = LessonFileKindZod.safeParse(name);
			if (!lessonId || !kind.success) continue;

			files[lessonId] = [...(files[lessonId] ?? []), kind.data];
		}

		token = res.NextContinuationToken;
	} while (token);

	return files;
}

export function deleteLessonFile(lessonId: string, kind: LessonFileKind) {
	return bucket.send(
		new DeleteObjectCommand({
			Bucket: MEDIA_BUCKET,
			Key: lessonFileKey(lessonId, kind),
		}),
	);
}
