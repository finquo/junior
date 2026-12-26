import type { CourseVideoResolution } from "./config";

export const COURSE_VIDEO_SOURCE_FILENAME = "video.mp4";
export const COURSE_VIDEO_MANIFEST_FILENAME = "master.m3u8";

export const COURSE_VIDEO_SOURCE_PATH = `source/${COURSE_VIDEO_SOURCE_FILENAME}`;
export const COURSE_VIDEO_MANIFEST_PATH = `hls/${COURSE_VIDEO_MANIFEST_FILENAME}`;
export const COURSE_VIDEO_HLS_DESTINATION_PATH = "hls/master";
/** Smallest HLS rendition (MediaConvert `NameModifier` `_<resolution>`), used for cheap frame previews. */
export const COURSE_VIDEO_PREVIEW_PATH = `${COURSE_VIDEO_HLS_DESTINATION_PATH}_${"360p" satisfies CourseVideoResolution}.m3u8`;
export const COURSE_VIDEO_THUMBNAIL_PATH = "thumbnail";
/** MediaConvert frame capture appends `.<7-digit counter>.jpg` to the destination name. */
export const COURSE_VIDEO_FRAME_CAPTURE_PATH = `${COURSE_VIDEO_THUMBNAIL_PATH}.0000000.jpg`;
/** Throwaway 1s clip: MediaConvert rejects jobs whose only output is a frame capture. Overwritten on every capture. */
export const COURSE_VIDEO_FRAME_CLIP_PATH = "thumbnail-clip";

export const COURSE_VIDEO_ROOT_PREFIX = "course/";

export const COURSE_VIDEO_SOURCE_KEY =
	/^course\/([A-Za-z0-9_-]+)\/source\/video\.mp4$/;

export const COURSE_VIDEO_FRAME_CAPTURE_KEY =
	/^course\/([A-Za-z0-9_-]+)\/thumbnail\.0000000\.jpg$/;

export const courseVideoPrefix = (videoId: string) => `course/${videoId}/`;

export const courseVideoKey = (videoId: string, path: string) =>
	`${COURSE_VIDEO_ROOT_PREFIX}${videoId}/${path}` as const;

export const courseVideoSourceKey = (videoId: string) =>
	courseVideoKey(videoId, COURSE_VIDEO_SOURCE_PATH);

export const courseVideoHlsKey = (videoId: string) =>
	courseVideoKey(videoId, COURSE_VIDEO_MANIFEST_PATH);

export const courseVideoThumbnailKey = (videoId: string) =>
	courseVideoKey(videoId, COURSE_VIDEO_THUMBNAIL_PATH);

export const courseCertificateKey = (courseId: string) =>
	`certificates/${courseId}` as const;

/** A file a coupon gives its buyers. `id` is a random uuid made when the admin picks the file. */
export const couponAssetKey = (id: string) => `coupons/${id}` as const;

export const courseVideoHlsFileKey = (videoId: string, file: string) =>
	courseVideoKey(videoId, `hls/${file}`);

const courseVideoHlsFilePattern = /^hls\/(.+)$/;

export function getCourseVideoFileUrl(
	videoId: string,
	path: string,
	token: string,
) {
	const base = `/api/stream/${encodeURIComponent(token)}/${videoId}`;

	if (path === COURSE_VIDEO_SOURCE_PATH) return base;

	const hlsFile = courseVideoHlsFilePattern.exec(path);
	if (hlsFile?.[1]) {
		return `${base}/hls/${hlsFile[1]}`;
	}

	return null;
}
