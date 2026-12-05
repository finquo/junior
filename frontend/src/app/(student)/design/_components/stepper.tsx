"use client";

import { StepperContent, StepperPanel } from "design/reui/stepper";
import { Slider } from "design/ui/slider";
import { SparkleIcon } from "lucide-react";
import { useState } from "react";
import { ProgressStepper } from "../../_components/progress-stepper";
import { Section } from "./section";

const steps = [
	{
		title: "Order Placed",
		summary: "Payment confirmed and the order sent to the warehouse.",
	},
	{
		title: "Processing",
		summary: "Items picked, packed and labelled at the Rotterdam hub.",
	},
	{
		title: "Dispatched",
		summary: "Handed to the carrier as 2 parcels under one waybill.",
	},
	{
		title: "In Transit",
		summary: "Flying from Amsterdam to New York, landing in about 6 hours.",
	},
	{
		title: "Customs",
		summary: "Import clearance at JFK, usually done within a day.",
	},
	{
		title: "Delivered",
		summary: "Expected at your door on Mar 7 before 18:00.",
	},
];

export function StepperDemo({
	icon = <SparkleIcon className="size-3.5" />,
	iconWrapperClassName,
	pendingClassName,
	completedClassName,
	dividerClassName,
}: {
	icon?: React.ReactNode;
	iconWrapperClassName?: string;
	pendingClassName?: string;
	completedClassName?: string;
	dividerClassName?: string;
}) {
	const [current, setCurrent] = useState(3.5);
	const lastStep = steps.length;

	return (
		<Section title="Stepper">
			<ProgressStepper
				steps={steps}
				value={current}
				onValueChange={setCurrent}
				ariaLabel="Shipment tracking"
				className="max-w-200"
				icon={icon}
				iconWrapperClassName={iconWrapperClassName}
				pendingClassName={pendingClassName}
				completedClassName={completedClassName}
				dividerClassName={dividerClassName}
			>
				<StepperPanel className="mt-6 text-center">
					{steps.map((item, index) => (
						<StepperContent key={item.title} value={index + 1}>
							<p className="font-heading text-sm">{item.title}</p>
							<p className="text-foreground/70 text-sm">{item.summary}</p>
						</StepperContent>
					))}
					<StepperContent value={lastStep + 1}>
						<p className="font-heading text-sm">Delivered</p>
						<p className="text-foreground/70 text-sm">
							Both parcels arrived and the order is complete.
						</p>
					</StepperContent>
					<div className="mt-4 flex justify-center">
						<Slider
							aria-label="Step"
							min={1}
							max={lastStep + 1}
							step={0.1}
							value={[current]}
							onValueChange={(value) =>
								setCurrent(Array.isArray(value) ? value[0] : value)
							}
							className="max-w-xs"
						/>
					</div>
				</StepperPanel>
			</ProgressStepper>
		</Section>
	);
}
