import {
	AudioDefaultSelection,
	HlsOutputSelection,
	HlsStreamInfResolution,
	type Output,
} from "@aws-sdk/client-mediaconvert";
import { createJob } from "@/aws/convert";
import { getCourseVideoBucketURL } from "./bucket";
import {
	COURSE_VIDEO_RESOLUTION_KEYS,
	COURSE_VIDEO_RESOLUTIONS,
} from "./config";
import {
	COURSE_VIDEO_FRAME_CLIP_PATH,
	COURSE_VIDEO_HLS_DESTINATION_PATH,
	COURSE_VIDEO_THUMBNAIL_PATH,
	courseVideoKey,
} from "./paths";

/** Zero-based `HH:MM:SS:00` timecode for whole seconds. */
const toTimecode = (seconds: number) =>
	`${new Date(seconds * 1000).toISOString().slice(11, 19)}:00`;

export function createCourseVideoConvertJob({
	videoId,
	sourceKey,
}: {
	videoId: string;
	sourceKey: string;
}) {
	const outputs: Output[] = COURSE_VIDEO_RESOLUTION_KEYS.map((resolution) => {
		const { width, height, bitrate } = COURSE_VIDEO_RESOLUTIONS[resolution];

		return {
			NameModifier: `_${resolution}`,
			ContainerSettings: { Container: "M3U8" },
			VideoDescription: {
				Width: width,
				Height: height,
				ScalingBehavior: "DEFAULT",
				CodecSettings: {
					Codec: "H_264",
					H264Settings: {
						Bitrate: bitrate,
						RateControlMode: "CBR",
					},
				},
			},
			AudioDescriptions: [
				{
					CodecSettings: {
						Codec: "AAC",
						AacSettings: {
							Bitrate: 128000,
							CodingMode: "CODING_MODE_2_0",
							SampleRate: 48000,
						},
					},
				},
			],
		};
	});

	return createJob({
		Inputs: [
			{
				FileInput: getCourseVideoBucketURL(sourceKey),
				AudioSelectors: {
					"Audio Selector 1": {
						DefaultSelection: AudioDefaultSelection.DEFAULT,
					},
				},
			},
		],
		OutputGroups: [
			{
				Name: "CourseVideoHls",
				OutputGroupSettings: {
					Type: "HLS_GROUP_SETTINGS",
					HlsGroupSettings: {
						Destination: getCourseVideoBucketURL(
							courseVideoKey(videoId, COURSE_VIDEO_HLS_DESTINATION_PATH),
						),
						OutputSelection: HlsOutputSelection.MANIFESTS_AND_SEGMENTS,
						SegmentLength: 6,
						MinSegmentLength: 2,
						StreamInfResolution: HlsStreamInfResolution.INCLUDE,
					},
				},
				Outputs: outputs,
			},
		],
	});
}

/**
 * Capture one JPEG frame at `seconds` into `course/<id>/thumbnail.0000000.jpg`.
 * The event Lambda then moves it onto the fixed thumbnail key.
 */
export function createCourseVideoFrameCaptureJob({
	videoId,
	sourceKey,
	seconds,
}: {
	videoId: string;
	sourceKey: string;
	seconds: number;
}) {
	return createJob({
		TimecodeConfig: { Source: "ZEROBASED" },
		Inputs: [
			{
				FileInput: getCourseVideoBucketURL(sourceKey),
				TimecodeSource: "ZEROBASED",
				InputClippings: [
					{
						StartTimecode: toTimecode(seconds),
						EndTimecode: toTimecode(seconds + 1),
					},
				],
			},
		],
		OutputGroups: [
			{
				Name: "CourseVideoThumbnail",
				OutputGroupSettings: {
					Type: "FILE_GROUP_SETTINGS",
					FileGroupSettings: {
						Destination: getCourseVideoBucketURL(
							courseVideoKey(videoId, COURSE_VIDEO_THUMBNAIL_PATH),
						),
					},
				},
				Outputs: [
					{
						ContainerSettings: { Container: "RAW" },
						VideoDescription: {
							CodecSettings: {
								Codec: "FRAME_CAPTURE",
								FrameCaptureSettings: {
									FramerateNumerator: 1,
									FramerateDenominator: 1,
									MaxCaptures: 1,
									Quality: 80,
								},
							},
						},
					},
				],
			},
			{
				// MediaConvert rejects jobs whose only outputs are frame captures.
				Name: "CourseVideoThumbnailClip",
				OutputGroupSettings: {
					Type: "FILE_GROUP_SETTINGS",
					FileGroupSettings: {
						Destination: getCourseVideoBucketURL(
							courseVideoKey(videoId, COURSE_VIDEO_FRAME_CLIP_PATH),
						),
					},
				},
				Outputs: [
					{
						ContainerSettings: { Container: "MP4" },
						VideoDescription: {
							Width: COURSE_VIDEO_RESOLUTIONS["360p"].width,
							Height: COURSE_VIDEO_RESOLUTIONS["360p"].height,
							ScalingBehavior: "DEFAULT",
							CodecSettings: {
								Codec: "H_264",
								H264Settings: {
									Bitrate: 200_000,
									RateControlMode: "CBR",
								},
							},
						},
					},
				],
			},
		],
	});
}
