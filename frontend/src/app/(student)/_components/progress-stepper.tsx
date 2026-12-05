"use client";

import { cn } from "cn";
import {
	Stepper,
	StepperItem,
	StepperNav,
	StepperSeparator,
	StepperTrigger,
} from "design/reui/stepper";
import { Badge } from "design/ui/badge";
import { SparkleIcon } from "lucide-react";

const tickMask =
	"mask-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220,0,5.5,4%22%3E%3Crect%20x=%221.75%22%20width=%222%22%20height=%224%22%20rx=%221%22/%3E%3C/svg%3E')] mask-size-[0.34375rem_100%] mask-repeat-space";

const lineShape =
	"m-0 rounded-none! group-data-[orientation=horizontal]/stepper-nav:h-1";

export function ProgressStepper({
	steps,
	value,
	onValueChange,
	ariaLabel,
	icon = <SparkleIcon className="size-3.5" />,
	iconWrapperClassName,
	pendingClassName,
	completedClassName,
	dividerClassName,
	className,
	children,
}: {
	steps: { title: string }[];
	value: number;
	onValueChange?: (value: number) => void;
	ariaLabel: string;
	icon?: React.ReactNode;
	iconWrapperClassName?: string;
	pendingClassName?: string;
	completedClassName?: string;
	dividerClassName?: string;
	className?: string;
	children?: React.ReactNode;
}) {
	const lastStep = steps.length;
	const activeStep = Math.floor(value);
	const fraction = value - activeStep;
	const allDone = value > lastStep;
	const pendingLine = cn(tickMask, "bg-foreground/25", pendingClassName);
	const completedLine = cn("bg-main", completedClassName);

	return null;

	if (lastStep === 0) return null;

	return (
		<Stepper
			value={value}
			onValueChange={onValueChange}
			className={className}
			aria-label={ariaLabel}
		>
			<StepperNav>
				{steps.map((item, index) => {
					const step = index + 1;
					const isActive = step === activeStep;
					const line = step < activeStep ? completedLine : pendingLine;

					return (
						<StepperItem
							key={item.title}
							step={step}
							disabled={!onValueChange}
							className="grid not-last:flex-auto grid-cols-[auto_1fr] grid-rows-[1.25rem_auto]"
						>
							{isActive ? (
								<span
									aria-hidden="true"
									className={`grid items-center ${
										step === lastStep
											? "grid-cols-[1fr_auto]"
											: "grid-cols-[1fr_auto_1fr]"
									}`}
								>
									<span
										className={cn(
											"h-1 group-first/step:rounded-s-full",
											completedLine,
										)}
									/>
									<Badge
										variant="main"
										className={cn("border-none px-0.75", iconWrapperClassName)}
									>
										{icon}
									</Badge>
									{step < lastStep && (
										<span
											className={cn("-ms-[0.109375rem] h-1", pendingLine)}
										/>
									)}
								</span>
							) : (
								<StepperSeparator
									className={cn(
										line,
										lineShape,
										"group-first/step:rounded-s-full! group-last/step:-me-[0.109375rem]",
									)}
								/>
							)}

							{step < lastStep && (
								<span className="flex min-w-0 flex-1 items-center gap-1">
									{step === activeStep && fraction > 0 ? (
										<span aria-hidden="true" className="flex h-1 flex-1">
											<span
												className={cn("h-1", completedLine)}
												style={{ width: `${fraction * 100}%` }}
											/>
											<span className={cn("h-1 flex-1", pendingLine)} />
										</span>
									) : (
										<StepperSeparator className={cn(line, lineShape)} />
									)}
									{step >= activeStep && (
										<span
											aria-hidden="true"
											className={cn(
												"me-1 h-3 w-0.5 shrink-0 rounded-full bg-foreground/40",
												dividerClassName,
											)}
										/>
									)}
								</span>
							)}

							<StepperTrigger
								tabIndex={allDone && step === lastStep ? 0 : undefined}
								aria-label={item.title}
								className="relative col-start-1 row-start-2 min-w-5.5 justify-center after:absolute after:-inset-1"
							>
								{step < activeStep && <span className="sr-only">, done</span>}
							</StepperTrigger>
						</StepperItem>
					);
				})}
			</StepperNav>
			{children}
		</Stepper>
	);
}
