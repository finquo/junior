"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { createContext, useContext } from "react";

/** Neo copy of `@/components/reui/timeline`, using the Base UI `render` prop instead of `asChild`. */

const TimelineContext = createContext<number>(1);

function Timeline({
	value = 1,
	orientation = "vertical",
	className,
	render,
	...props
}: useRender.ComponentProps<"div"> & {
	value?: number;
	orientation?: "horizontal" | "vertical";
}) {
	const element = useRender({
		defaultTagName: "div",
		render,
		props: mergeProps<"div">(
			{
				className: cn(
					"group/timeline flex data-[orientation=horizontal]:w-full data-[orientation=horizontal]:flex-row data-[orientation=vertical]:flex-col",
					className,
				),
				"data-orientation": orientation,
				"data-slot": "timeline",
			} as React.ComponentProps<"div">,
			props,
		),
	});

	return (
		<TimelineContext.Provider value={value}>{element}</TimelineContext.Provider>
	);
}

function TimelineItem({
	step,
	className,
	render,
	...props
}: useRender.ComponentProps<"div"> & { step: number }) {
	const activeStep = useContext(TimelineContext);

	return useRender({
		defaultTagName: "div",
		render,
		props: mergeProps<"div">(
			{
				className: cn(
					"group/timeline-item relative flex flex-1 flex-col gap-0.5 group-data-[orientation=vertical]/timeline:ms-8 group-data-[orientation=horizontal]/timeline:mt-8 group-data-[orientation=horizontal]/timeline:not-last:pe-8 group-data-[orientation=vertical]/timeline:not-last:pb-6",
					className,
				),
				"data-completed": step <= activeStep || undefined,
				"data-slot": "timeline-item",
			} as React.ComponentProps<"div">,
			props,
		),
	});
}

function TimelineHeader({
	className,
	render,
	...props
}: useRender.ComponentProps<"div">) {
	return useRender({
		defaultTagName: "div",
		render,
		props: mergeProps<"div">(
			{
				className: cn(
					"grid auto-rows-min items-start gap-2 has-data-[slot=timeline-action]:grid-cols-[1fr_auto]",
					className,
				),
				"data-slot": "timeline-header",
			} as React.ComponentProps<"div">,
			props,
		),
	});
}

function TimelineTitle({
	className,
	render,
	...props
}: useRender.ComponentProps<"h3">) {
	return useRender({
		defaultTagName: "h3",
		render,
		props: mergeProps<"h3">(
			{
				className: cn("font-heading text-base", className),
				"data-slot": "timeline-title",
			} as React.ComponentProps<"h3">,
			props,
		),
	});
}

function TimelineAction({
	className,
	render,
	...props
}: useRender.ComponentProps<"div">) {
	return useRender({
		defaultTagName: "div",
		render,
		props: mergeProps<"div">(
			{
				className: cn(
					"col-start-2 row-span-2 row-start-1 flex flex-row flex-wrap items-center justify-end gap-2 self-start justify-self-end",
					className,
				),
				"data-slot": "timeline-action",
			} as React.ComponentProps<"div">,
			props,
		),
	});
}

function TimelineContent({
	className,
	render,
	...props
}: useRender.ComponentProps<"div">) {
	return useRender({
		defaultTagName: "div",
		render,
		props: mergeProps<"div">(
			{
				className: cn("font-base text-foreground text-sm", className),
				"data-slot": "timeline-content",
			} as React.ComponentProps<"div">,
			props,
		),
	});
}

function TimelineIndicator({
	className,
	...props
}: React.ComponentProps<"div">) {
	return (
		<div
			aria-hidden="true"
			data-slot="timeline-indicator"
			className={cn(
				"absolute size-5 rounded-full border-2 border-border bg-secondary-background group-data-[orientation=horizontal]/timeline:-top-6 group-data-[orientation=vertical]/timeline:top-0 group-data-[orientation=horizontal]/timeline:left-0 group-data-[orientation=vertical]/timeline:-left-6 group-data-[orientation=vertical]/timeline:-translate-x-1/2 group-data-[orientation=horizontal]/timeline:-translate-y-1/2 group-data-completed/timeline-item:bg-main group-data-completed/timeline-item:shadow-shadow",
				className,
			)}
			{...props}
		/>
	);
}

function TimelineSeparator({
	className,
	...props
}: React.ComponentProps<"div">) {
	return (
		<div
			aria-hidden="true"
			data-slot="timeline-separator"
			className={cn(
				"absolute self-start bg-border group-data-[orientation=horizontal]/timeline:-top-6 group-data-[orientation=vertical]/timeline:-left-6 group-data-[orientation=horizontal]/timeline:h-0.5 group-data-[orientation=vertical]/timeline:h-[calc(100%-1.5rem)] group-data-[orientation=horizontal]/timeline:w-[calc(100%-1.5rem)] group-data-[orientation=vertical]/timeline:w-0.5 group-data-[orientation=horizontal]/timeline:translate-x-5.5 group-data-[orientation=vertical]/timeline:-translate-x-1/2 group-data-[orientation=horizontal]/timeline:-translate-y-1/2 group-data-[orientation=vertical]/timeline:translate-y-5.5",
				className,
			)}
			{...props}
		/>
	);
}

export {
	Timeline,
	TimelineAction,
	TimelineContent,
	TimelineHeader,
	TimelineIndicator,
	TimelineItem,
	TimelineSeparator,
	TimelineTitle,
};
