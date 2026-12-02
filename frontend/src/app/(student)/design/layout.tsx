import "design/globals.css";

export default function Layout({ children }: LayoutProps<"/design">) {
	return <div className="flex flex-col gap-6">{children}</div>;
}
