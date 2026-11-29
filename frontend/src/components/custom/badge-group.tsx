import { cn } from "cn";
import type * as React from "react";

export function BadgeGroup({
	className,
	...props
}: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="badge-group"
			className={cn(
				"flex w-fit flex-row flex-wrap items-center gap-2",
				className,
			)}
			{...props}
		/>
	);
}
