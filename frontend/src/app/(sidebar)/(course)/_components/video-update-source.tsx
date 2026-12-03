"use client";

import { api } from "@/hooks/api";
import { LoadQuery } from "@/hooks/load";
import { getServerBaseUrl } from "@/hooks/url";
import { VideoFramePicker } from "./video-frame-picker";

export function VideoUpdateSource({
	videoId,
	thumbnailSelected,
	thumbnailAt,
	onThumbnailAtChange,
	disabled,
	children,
}: {
	videoId: string;
	thumbnailSelected: boolean;
	thumbnailAt: number | undefined;
	onThumbnailAtChange: (value: number) => void;
	disabled: boolean;
	children: (props: { src: string; hls: boolean }) => React.ReactNode;
}) {
	return (
		<LoadQuery
			label="Video source"
			api={api.stream.playUrl.queryOptions({ input: { videoId } })}
		>
			{(playback) => {
				const previewUrl = getServerBaseUrl(playback.previewUrl ?? undefined);
				return (
					<LoadQuery
						label="Video preview"
						api={{
							queryKey: ["course-video-preview", previewUrl] as const,
							queryFn: async () => {
								const response = await fetch(previewUrl, {
									method: "HEAD",
								});
								return response.ok;
							},
							staleTime: Number.POSITIVE_INFINITY,
							refetchOnWindowFocus: false,
						}}
					>
						{(hasPreview) => {
							// Fall back to the source MP4 only until HLS exists.
							const hls = hasPreview === true;
							const src = hls
								? previewUrl
								: getServerBaseUrl(playback.sourceUrl ?? undefined);
							return (
								<>
									<VideoFramePicker
										src={src}
										hls={hls}
										value={thumbnailAt}
										onValueChange={onThumbnailAtChange}
										disabled={disabled}
										ignored={thumbnailSelected}
									/>
									{children({ src, hls })}
								</>
							);
						}}
					</LoadQuery>
				);
			}}
		</LoadQuery>
	);
}
