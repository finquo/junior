export default function Layout({ children }: LayoutProps<"/design">) {
	return <div className="flex flex-col gap-6 p-4 font-base">{children}</div>;
}
