export function Section({
	title,
	children,
}: {
	title: string;
	children: React.ReactNode;
}) {
	return (
		<section className="flex flex-col gap-4 rounded-base border-2 border-border bg-secondary-background p-6 shadow-shadow">
			<h2 className="font-heading text-2xl">{title}</h2>
			{children}
		</section>
	);
}

export function Row({ children }: { children: React.ReactNode }) {
	return <div className="flex flex-wrap items-center gap-4">{children}</div>;
}
