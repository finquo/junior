import { GetObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { bucket } from "@/aws/bucket";
import { MEDIA_BUCKET } from "@/aws/config";
import { isNotFound } from "./bucket";
import { courseVideoHlsFileKey } from "./paths";

export function streamContentType(key: string) {
	if (key.endsWith(".m3u8")) return "application/vnd.apple.mpegurl";
	if (key.endsWith(".ts")) return "video/mp2t";
	if (key.endsWith(".mp4")) return "video/mp4";
	return "application/octet-stream";
}

/** Seconds until the stream token expires, so signed links never outlive it. */
export const getStreamExpiresIn = (expiresAt: number) =>
	Math.max(60, Math.floor((expiresAt - Date.now()) / 1000));

export async function hasStreamFile(key: string) {
	try {
		await bucket.send(
			new HeadObjectCommand({ Bucket: MEDIA_BUCKET, Key: key }),
		);
		return true;
	} catch (error) {
		if (isNotFound(error)) return false;
		throw error;
	}
}

/** Presigned S3 GET link, so the browser downloads video bytes straight from the bucket. */
export function getStreamFileURL(key: string, expiresIn: number) {
	return getSignedUrl(
		bucket,
		new GetObjectCommand({
			Bucket: MEDIA_BUCKET,
			Key: key,
			ResponseContentType: streamContentType(key),
		}),
		{ expiresIn },
	);
}

export async function getStreamPlaylist(key: string) {
	try {
		const res = await bucket.send(
			new GetObjectCommand({ Bucket: MEDIA_BUCKET, Key: key }),
		);
		return (await res.Body?.transformToString()) ?? null;
	} catch (error) {
		if (isNotFound(error)) return null;
		throw error;
	}
}

/**
 * Replace every segment line in an HLS playlist with a presigned S3 link.
 * Lines pointing at other playlists (`*.m3u8`, e.g. the renditions listed in
 * the master playlist) stay relative, so the player fetches them through this
 * route again and gets freshly signed segments.
 *
 * Our MediaConvert output has no `URI="..."` tag attributes that point at
 * segments (no encryption keys, no fMP4 init maps), so only URI lines are signed.
 */
export async function signStreamPlaylist(
	playlist: string,
	videoId: string,
	expiresIn: number,
) {
	const lines = await Promise.all(
		playlist.split("\n").map((line) => {
			const uri = line.trim();
			if (!uri || uri.startsWith("#") || uri.endsWith(".m3u8")) return line;
			return getStreamFileURL(courseVideoHlsFileKey(videoId, uri), expiresIn);
		}),
	);

	return lines.join("\n");
}
