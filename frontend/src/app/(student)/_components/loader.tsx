export function Loader() {
	return (
		<div className="flex h-full items-center justify-center p-8">
			<img
				data-slot="spinner"
				role="status"
				aria-label="Loading"
				src="/logo-animated.svg"
			/>
		</div>
	);
}
