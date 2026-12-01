import {
	CopyObjectCommand,
	DeleteObjectCommand,
	GetObjectCommand,
	HeadObjectCommand,
	ListObjectsV2Command,
	PutObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { bucket } from "@/aws/bucket";
import { MEDIA_BUCKET } from "@/aws/config";
import {
	COURSE_VIDEO_FRAME_CAPTURE_PATH,
	COURSE_VIDEO_MANIFEST_PATH,
	COURSE_VIDEO_ROOT_PREFIX,
	COURSE_VIDEO_SOURCE_FILENAME,
	COURSE_VIDEO_SOURCE_KEY,
	COURSE_VIDEO_SOURCE_PATH,
	courseVideoHlsKey,
	courseVideoKey,
	courseVideoPrefix,
	courseVideoThumbnailKey,
} from "./paths";

export const getCourseVideoBucketURL = (key: string) =>
	`s3://${MEDIA_BUCKET}/${key}`;

export function isNotFound(error: unknown) {
	const err = error as {
		name?: string;
		$metadata?: { httpStatusCode?: number };
	};

	return (
		err?.name === "NotFound" ||
		err?.name === "NoSuchKey" ||
		err?.$metadata?.httpStatusCode === 404
	);
}

export async function getCourseVideoMeta(key: string) {
	try {
		const res = await bucket.send(
			new HeadObjectCommand({ Bucket: MEDIA_BUCKET, Key: key }),
		);
		return {
			size: res.ContentLength ?? null,
			lastModified: res.LastModified?.getTime() ?? null,
		};
	} catch (error) {
		if (isNotFound(error)) return null;
		throw error;
	}
}

export async function listCourseVideos() {
	const sources = new Map<
		string,
		{ key: string; size: number | null; lastModified: number | null }
	>();
	let token: string | undefined;

	do {
		const res = await bucket.send(
			new ListObjectsV2Command({
				Bucket: MEDIA_BUCKET,
				Prefix: COURSE_VIDEO_ROOT_PREFIX,
				ContinuationToken: token,
			}),
		);

		for (const item of res.Contents ?? []) {
			if (!item.Key) continue;

			const match = COURSE_VIDEO_SOURCE_KEY.exec(item.Key);
			if (!match?.[1]) continue;

			sources.set(match[1], {
				key: item.Key,
				size: item.Size ?? null,
				lastModified: item.LastModified?.getTime() ?? null,
			});
		}

		token = res.NextContinuationToken;
	} while (token);

	const videos = await Promise.all(
		[...sources].map(async ([videoId, source]) => {
			const hlsKey = courseVideoHlsKey(videoId);
			const hls = await getCourseVideoMeta(hlsKey);

			return {
				videoId,
				source,
				hls: hls ? { key: hlsKey, ...hls } : null,
			};
		}),
	);

	return videos.sort((a, b) => a.videoId.localeCompare(b.videoId));
}

const fileRank = (path: string) => {
	if (path === COURSE_VIDEO_SOURCE_PATH) return 0;
	if (path === COURSE_VIDEO_MANIFEST_PATH) return 1;
	if (path.startsWith("hls/") && path.endsWith(".m3u8")) return 2;
	if (path.startsWith("hls/")) return 3;
	return 4;
};

export async function listCourseVideoFiles(videoId: string) {
	const prefix = courseVideoPrefix(videoId);
	const files: {
		path: string;
		size: number | null;
		lastModified: number | null;
	}[] = [];
	let token: string | undefined;

	do {
		const res = await bucket.send(
			new ListObjectsV2Command({
				Bucket: MEDIA_BUCKET,
				Prefix: prefix,
				ContinuationToken: token,
			}),
		);

		for (const item of res.Contents ?? []) {
			if (!item.Key?.startsWith(prefix)) continue;

			const path = item.Key.slice(prefix.length);
			if (!path) continue;

			files.push({
				path,
				size: item.Size ?? null,
				lastModified: item.LastModified?.getTime() ?? null,
			});
		}

		token = res.NextContinuationToken;
	} while (token);

	return files.sort(
		(a, b) =>
			fileRank(a.path) - fileRank(b.path) || a.path.localeCompare(b.path),
	);
}

export function createCourseVideoUploadURL({
	key,
	contentType,
	metadata,
	expiresIn = 3600,
}: {
	key: string;
	contentType: string;
	metadata?: Record<string, string>;
	expiresIn?: number;
}) {
	return getSignedUrl(
		bucket,
		new PutObjectCommand({
			Bucket: MEDIA_BUCKET,
			Key: key,
			ContentType: contentType,
			Metadata: metadata,
		}),
		{ expiresIn },
	);
}

export async function getCourseVideoMetadata(key: string) {
	const res = await bucket.send(
		new HeadObjectCommand({ Bucket: MEDIA_BUCKET, Key: key }),
	);
	return res.Metadata ?? {};
}

/** Move a MediaConvert frame capture onto the fixed thumbnail key. */
export async function promoteCourseVideoFrameCapture(videoId: string) {
	const source = courseVideoKey(videoId, COURSE_VIDEO_FRAME_CAPTURE_PATH);

	await bucket.send(
		new CopyObjectCommand({
			Bucket: MEDIA_BUCKET,
			CopySource: `${MEDIA_BUCKET}/${source}`,
			Key: courseVideoThumbnailKey(videoId),
			ContentType: "image/jpeg",
			MetadataDirective: "REPLACE",
		}),
	);
	await deleteCourseVideoFile(source);
}

export function getCourseVideoDownloadURL(key: string, expiresIn = 3600) {
	const filename = key.split("/").pop() ?? COURSE_VIDEO_SOURCE_FILENAME;

	return getSignedUrl(
		bucket,
		new GetObjectCommand({
			Bucket: MEDIA_BUCKET,
			Key: key,
			ResponseContentType: "application/octet-stream",
			ResponseContentDisposition: `attachment; filename="${filename}"`,
		}),
		{ expiresIn },
	);
}

export async function getCourseVideoThumbnailURL(
	videoId: string,
	expiresIn = 3600,
) {
	const key = courseVideoThumbnailKey(videoId);
	const meta = await getCourseVideoMeta(key);
	if (!meta) return null;

	return getSignedUrl(
		bucket,
		new GetObjectCommand({ Bucket: MEDIA_BUCKET, Key: key }),
		{ expiresIn },
	);
}

export async function deleteCourseVideoFile(key: string) {
	await bucket.send(
		new DeleteObjectCommand({
			Bucket: MEDIA_BUCKET,
			Key: key,
		}),
	);
}
