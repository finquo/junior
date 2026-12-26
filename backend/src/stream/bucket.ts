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
	couponAssetKey,
	courseCertificateKey,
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

async function readRange(key: string, start: number, length: number) {
	const res = await bucket.send(
		new GetObjectCommand({
			Bucket: MEDIA_BUCKET,
			Key: key,
			Range: `bytes=${start}-${start + length - 1}`,
		}),
	);
	return Buffer.from((await res.Body?.transformToByteArray()) ?? []);
}

/**
 * Video length in seconds, read from the MP4 `mvhd` header with a few tiny
 * ranged GETs (never the whole 1GB file). Top-level boxes are skipped by size
 * until `moov`, which is at the end of the file unless the MP4 is "faststart".
 * Returns null when the file has no readable `moov`/`mvhd`.
 */
export async function getCourseVideoDuration(key: string) {
	const meta = await getCourseVideoMeta(key);
	const fileSize = meta?.size ?? 0;
	let offset = 0;

	while (offset + 8 <= fileSize) {
		const header = await readRange(key, offset, 16);
		let size = header.readUInt32BE(0);
		const type = header.toString("latin1", 4, 8);
		if (size === 1) size = Number(header.readBigUInt64BE(8));
		if (size === 0) size = fileSize - offset;
		if (size < 8) return null;

		if (type === "moov") {
			// `mvhd` is the first child: 8-byte moov header, then its own box.
			const mvhd = await readRange(key, offset + 8, 40);
			if (mvhd.toString("latin1", 4, 8) !== "mvhd") return null;

			// Skip box size + type (8), then version (1) + flags (3).
			const version = mvhd.readUInt8(8);
			const timescale = mvhd.readUInt32BE(version === 1 ? 28 : 20);
			const duration =
				version === 1
					? Number(mvhd.readBigUInt64BE(32))
					: mvhd.readUInt32BE(24);
			return timescale > 0 ? duration / timescale : null;
		}

		offset += size;
	}

	return null;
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

/** Presigned PUT so the browser uploads straight to `certificates/<courseId>`. */
export function createCourseCertificateUploadURL({
	courseId,
	contentType,
	expiresIn = 600,
}: {
	courseId: string;
	contentType: string;
	expiresIn?: number;
}) {
	return getSignedUrl(
		bucket,
		new PutObjectCommand({
			Bucket: MEDIA_BUCKET,
			Key: courseCertificateKey(courseId),
			ContentType: contentType,
		}),
		{ expiresIn },
	);
}

export async function hasCourseCertificate(courseId: string) {
	try {
		await bucket.send(
			new HeadObjectCommand({
				Bucket: MEDIA_BUCKET,
				Key: courseCertificateKey(courseId),
			}),
		);
		return true;
	} catch (error) {
		if (isNotFound(error)) return false;
		throw error;
	}
}

export function getCourseCertificateDownloadURL(
	courseId: string,
	expiresIn = 3600,
) {
	return getSignedUrl(
		bucket,
		new GetObjectCommand({
			Bucket: MEDIA_BUCKET,
			Key: courseCertificateKey(courseId),
		}),
		{ expiresIn },
	);
}

export function deleteCourseCertificate(courseId: string) {
	return deleteCourseVideoFile(courseCertificateKey(courseId));
}

/** Presigned PUT so the admin browser uploads straight to `coupons/<id>`. */
export function createCouponAssetUploadURL({
	id,
	contentType,
	expiresIn = 600,
}: {
	id: string;
	contentType: string;
	expiresIn?: number;
}) {
	return getSignedUrl(
		bucket,
		new PutObjectCommand({
			Bucket: MEDIA_BUCKET,
			Key: couponAssetKey(id),
			ContentType: contentType,
		}),
		{ expiresIn },
	);
}

/** Forces a download with the original file name. */
export function getCouponAssetDownloadURL(
	key: string,
	name: string,
	expiresIn = 600,
) {
	return getSignedUrl(
		bucket,
		new GetObjectCommand({
			Bucket: MEDIA_BUCKET,
			Key: key,
			ResponseContentDisposition: `attachment; filename="${name.replace(/"/g, "")}"`,
		}),
		{ expiresIn },
	);
}

export function deleteCouponAsset(key: string) {
	return deleteCourseVideoFile(key);
}
