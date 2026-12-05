import { cn } from "cn";

/**
 * Finquo Junior lockup: colored mark plus wordmark. `text.svg` is white, so
 * it reads correctly in dark mode and is inverted for light mode.
 */
export function Logo({ className }: { className?: string }) {
	return (
		<span
			role="img"
			aria-label="Finquo Junior"
			className={cn("inline-flex items-center gap-2", className)}
		>
			<img src="/logo.svg" alt="" className="h-full w-auto" />
			<img
				src="/text.svg"
				alt=""
				className="h-[72%] w-auto invert transition-[filter] duration-300 ease-out motion-reduce:transition-none dark:invert-0"
			/>
		</span>
	);
}
