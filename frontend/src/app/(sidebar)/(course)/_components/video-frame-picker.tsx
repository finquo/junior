"use client";

import { useRef, useState } from "react";
import {
	Field,
	FieldContent,
	FieldDescription,
	FieldLabel,
} from "@/components/ui/field";
import { Slider } from "@/components/ui/slider";

const formatSeconds = (seconds: number) =>
	new Date(seconds * 1000).toISOString().slice(11, 19);

/**
 * Preview a video (local object URL or streamed source) and pick a
 * whole-second timestamp. The backend captures that frame with MediaConvert.
 */
export function VideoFramePicker({
	src,
	value,
	onValueChange,
	disabled,
	ignored,
}: {
	src: string;
	value: number | undefined;
	onValueChange: (value: number) => void;
	disabled: boolean;
	ignored: boolean;
}) {
	const videoRef = useRef<HTMLVideoElement>(null);
	const [duration, setDuration] = useState(0);

	// Frame capture clips [t, t + 1), so the last pickable second is duration - 1.
	const max = Math.max(0, Math.floor(duration) - 1);
	const selected = value ?? 0;

	let description =
		"Optional. Drag the slider to pick a frame for the thumbnail.";
	if (value !== undefined) {
		description = `Frame at ${formatSeconds(value)} will be captured on save.`;
	}
	if (ignored) {
		description =
			"A thumbnail image is selected, so the picked frame is ignored.";
	}

	return (
		<Field>
			<FieldContent>
				<FieldLabel htmlFor="video-frame">Thumbnail Frame</FieldLabel>
				<FieldDescription>{description}</FieldDescription>
			</FieldContent>
			<video
				ref={videoRef}
				src={src}
				muted
				playsInline
				preload="auto"
				className="w-full rounded-lg"
				onLoadedMetadata={(event) => {
					const next = event.currentTarget.duration;
					setDuration(Number.isFinite(next) ? next : 0);
				}}
			/>
			<Slider
				id="video-frame"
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
		</Field>
	);
}
