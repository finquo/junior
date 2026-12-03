export default function Layout({ children }: LayoutProps<"/design">) {
	return <div className="flex flex-col gap-6 py-6 font-base">{children}</div>;
}
