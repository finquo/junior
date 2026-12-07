"use client";

import { cn } from "cn";
import { Tooltip, TooltipContent, TooltipTrigger } from "design/ui/tooltip";
import { Fragment } from "react";

function SegmentProgressRaw({
	segments,
	progress,
	ariaLabel = "Progress",
	pendingClassName,
	completedClassName,
	dividerClassName,
	className,
}: {
	segments: number[];
	progress: number;
	ariaLabel?: string;
	icon?: React.ReactNode;
	iconWrapperClassName?: string;
	pendingClassName?: string;
	completedClassName?: string;
	dividerClassName?: string;
	className?: string;
}) {
	const stepsCount = segments.length;

	if (stepsCount === 0) return null;

	// `progress` is 1-based: 1.5 fills half of the first segment, 4.0 fills
	// segments 1-3 and leaves the fourth at zero. The fraction fills that
	// segment's solid bar, the rest of it stays ticked.
	const max = stepsCount + 1;
	const clamped = Math.min(Math.max(progress, 1), max);
	const activeStep = Math.floor(clamped);
	const fraction = clamped - activeStep;
	const activeIndex = activeStep - 1;
	const pendingLine = cn(
		"mx-auto h-3 w-0.5 shrink-0 rounded-full bg-foreground/25 md:w-1",
		pendingClassName,
	);
	const completedLine = cn("h-4 shrink-0 bg-main", completedClassName);
	const divider = cn(
		"mx-1.5 h-5 w-1 shrink-0 rounded-full bg-foreground/40 md:w-1.5",
		dividerClassName,
	);
	const marker = (
		<span className="mx-1.5 ms-0 h-5 w-1 shrink-0 scale-150 rounded-full bg-foreground/40 bg-main md:w-1.5" />
	);

	return (
		<div
			role="progressbar"
			aria-label={ariaLabel}
			aria-valuemin={1}
			aria-valuemax={max}
			aria-valuenow={clamped}
			className={cn("my-5 flex h-5 w-full items-center", className)}
		>
			{/* Dividers live only past the fill point: one before each pending
			    segment and one closing the track. The filled run stays flush so
			    the solid bar never gets cut by a divider. */}
			{segments.map((count, index) => {
				const isActive = index === activeIndex;
				const isDone = index < activeIndex;
				const done = isActive
					? Math.min(Math.floor(fraction * count + 1e-9), count)
					: 0;
				const pending = count - done;

				return (
					// biome-ignore lint/suspicious/noArrayIndexKey: segments are a fixed, ordered track
					<Fragment key={index}>
						{index > activeIndex && (
							<span aria-hidden="true" className={divider} />
						)}
						<div className="flex h-5 flex-1 items-center">
							{isDone ? (
								<span
									aria-hidden="true"
									className={cn(
										completedLine,
										"w-full",
										index === 0 && "rounded-s-lg",
									)}
								/>
							) : (
								<>
									{done > 0 && (
										<span
											aria-hidden="true"
											className={completedLine}
											style={{ flexBasis: 0 }}
										/>
									)}
									{isActive && marker}
									{pending > 0 && (
										<span
											aria-hidden="true"
											className="flex h-3 flex-1 items-center justify-between"
											style={
												done > 0
													? { flexBasis: 0, flexGrow: pending }
													: undefined
											}
										>
											{Array.from({ length: pending }, (_, mark) => (
												// biome-ignore lint/suspicious/noArrayIndexKey: ticks are identical and fixed by count
												<span key={mark} className={pendingLine} />
											))}
										</span>
									)}
								</>
							)}
						</div>
					</Fragment>
				);
			})}
			{/* At the end no segment is active, so park the marker at the
			    track's end instead of dropping it. */}
			{activeIndex >= stepsCount && marker}
			{stepsCount > activeIndex && (
				<span aria-hidden="true" className={divider} />
			)}
		</div>
	);
}
export const SegmentProgress = (
	props: Parameters<typeof SegmentProgressRaw>[0],
) => (
	<Tooltip>
		<TooltipTrigger render={<div />}>
			<SegmentProgressRaw {...props} />
		</TooltipTrigger>
		<TooltipContent>
			<p>
				{props.ariaLabel}:{" "}
				<span className="text-main">
					{props.progress}/{props.segments.length}
				</span>
			</p>
		</TooltipContent>
	</Tooltip>
);
