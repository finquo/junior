"use client";

import { Button } from "design/ui/button";
import { ButtonGroup } from "design/ui/button-group";
import { Slider } from "design/ui/slider";
import { useState } from "react";
import { SegmentProgress } from "../../_components/segment-progress";
import { Section } from "./section";

export function StepperDemo({
	segments = [10, 10, 5, 6, 1],
	progress = 1.5,
	icon,
	iconWrapperClassName,
	pendingClassName,
	completedClassName,
	dividerClassName,
}: {
	segments?: number[];
	progress?: number;
	icon?: React.ReactNode;
	iconWrapperClassName?: string;
	pendingClassName?: string;
	completedClassName?: string;
	dividerClassName?: string;
}) {
	const [current, setCurrent] = useState(progress);
	const lastStep = segments.length + 1;

	return (
		<Section title="Segment Progress">
			<SegmentProgress
				segments={segments}
				progress={current}
				ariaLabel="Shipment tracking"
				className="max-w-200"
				icon={icon}
				iconWrapperClassName={iconWrapperClassName}
				pendingClassName={pendingClassName}
				completedClassName={completedClassName}
				dividerClassName={dividerClassName}
			/>
			<div className="flex justify-center">
				<Slider
					aria-label="Progress"
					min={1}
					max={lastStep}
					step={0.1}
					value={[current]}
					onValueChange={(value) =>
						setCurrent(Array.isArray(value) ? value[0] : value)
					}
					className="max-w-xs"
				/>
			</div>
			<div className="flex justify-center">
				<ButtonGroup>
					<Button variant="amber" onClick={() => setCurrent(1)}>
						Reset
					</Button>
					<Button onClick={() => setCurrent(lastStep)}>Complete</Button>
				</ButtonGroup>
			</div>
		</Section>
	);
}
