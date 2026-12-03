import { cn } from "cn";

export function Container({
	children,
	className,
}: {
	children: React.ReactNode;
	className?: string;
}) {
	return (
		<div className={cn("w-full min-w-0 p-3 md:p-6", className)}>{children}</div>
	);
}
