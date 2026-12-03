import "design/globals.css";
import { Toaster } from "design/ui/toast";
import { TooltipProvider } from "design/ui/tooltip";

/**
 * CSS plus the neo providers for every `(student)` route. The auth gate and
 * shell live in `student/layout.tsx`.
 */
export default function Layout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<Toaster>
			<TooltipProvider>{children}</TooltipProvider>
		</Toaster>
	);
}
