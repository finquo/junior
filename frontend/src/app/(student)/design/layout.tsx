import "design/globals.css";
import { Toaster } from "design/ui/toast";
import { TooltipProvider } from "design/ui/tooltip";

export default function Layout({ children }: LayoutProps<"/design">) {
	return (
		<Toaster>
			<TooltipProvider>
				<div className="flex flex-col gap-6 py-6 font-base">{children}</div>
			</TooltipProvider>
		</Toaster>
	);
}
