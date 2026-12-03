"use client";

import { HlsJsVideo } from "@videojs/react/media/hlsjs-video";
import { XIcon } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Field,
	FieldContent,
	FieldDescription,
	FieldLabel,
} from "@/components/ui/field";
import { Slider } from "@/components/ui/slider";

const formatSeconds = (seconds: number) =>
	new Date(seconds * 1000).toISOString().slice(11, 19);

const thumbnailHelper = (value: number | undefined) =>
	value === undefined
		? "Optional. Drag the slider to pick a frame for the thumbnail."
		: `Frame at ${formatSeconds(value)} will be captured on save.`;

/**
 * Preview a video and pick a whole-second timestamp. The backend captures that
 * frame from the source with MediaConvert. Pass `hls` to preview an HLS
 * playlist (the low-res rendition) instead of a progressive file, so seeking
 * only fetches small segments.
 */
export function VideoFramePicker({
	src,
	value,
	onValueChange,
	disabled,
	ignored,
	hls = false,
	id = "video-frame",
	label = "Thumbnail Frame",
	description,
	onClear,
}: {
	src: string;
	value: number | undefined;
	onValueChange: (value: number) => void;
	disabled: boolean;
	ignored: boolean;
	hls?: boolean;
	id?: string;
	label?: string;
	description?: string;
	onClear?: () => void;
}) {
	const videoRef = useRef<HTMLVideoElement>(null);
	const [duration, setDuration] = useState(0);

	// Frame capture clips [t, t + 1), so the last pickable second is duration - 1.
	const max = Math.max(0, Math.floor(duration) - 1);
	const selected = value ?? 0;

	const helper = ignored
		? "A thumbnail image is selected, so the picked frame is ignored."
		: (description ?? thumbnailHelper(value));

	const handleLoadedMetadata = (
		event: React.SyntheticEvent<HTMLVideoElement>,
	) => {
		const next = event.currentTarget.duration;
		setDuration(Number.isFinite(next) ? next : 0);
	};

	const Media = hls ? HlsJsVideo : "video";

	return (
		<Field>
			<FieldContent>
				<FieldLabel htmlFor={id}>{label}</FieldLabel>
				<FieldDescription>{helper}</FieldDescription>
			</FieldContent>
			<Media
				ref={videoRef}
				src={src}
				muted
				playsInline
				preload="metadata"
				className="w-full rounded-lg"
				onLoadedMetadata={handleLoadedMetadata}
			/>
			<Slider
				id={id}
				min={0}
				max={max}
				step={1}
				value={[selected]}
				disabled={disabled || max === 0}
				onValueChange={([next]) => {
					if (next === undefined) return;
					if (videoRef.current) videoRef.current.currentTime = next;
					onValueChange(next);
				}}
			/>
			<FieldDescription>
				{formatSeconds(selected)} / {formatSeconds(Math.floor(duration))}
			</FieldDescription>
			{onClear && value !== undefined && (
				<Button
					type="button"
					variant="outline"
					size="sm"
					disabled={disabled}
					onClick={onClear}
				>
					<XIcon />
					Clear
				</Button>
			)}
		</Field>
	);
}
