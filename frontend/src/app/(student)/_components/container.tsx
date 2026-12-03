import { cn } from "cn";

/**
 * Student page padding. `center` fills the viewport and centres a single
 * child (login, auth errors); the child sets its own max width.
 */
export function Container({
	children,
	className,
	center = false,
}: {
	children: React.ReactNode;
	className?: string;
	center?: boolean;
}) {
	return (
		<div
			className={cn(
				"w-full min-w-0 p-3 md:p-6",
				center &&
					"flex min-h-svh flex-col items-center justify-center bg-background font-base",
				className,
			)}
		>
			{children}
		</div>
	);
}
