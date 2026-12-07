"use client";

import "design/globals.css";
import {
	ToastList,
	ToastPortal,
	ToastProvider,
	ToastViewport,
	toast,
} from "design/ui/toast";
import { TooltipProvider } from "design/ui/tooltip";
import { useEffect, useState } from "react";

/**
 * CSS plus the neo providers for every `(student)` route. The auth gate and
 * shell live in `student/layout.tsx`.
 */
export default function Layout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	const [container, setContainer] = useState<HTMLElement | null>(null);

	useEffect(() => {
		const onChange = () => {
			setContainer(
				document.fullscreenElement instanceof HTMLElement
					? document.fullscreenElement
					: null,
			);
		};
		document.addEventListener("fullscreenchange", onChange);
		return () => document.removeEventListener("fullscreenchange", onChange);
	}, []);

	return (
		<ToastProvider toastManager={toast}>
			<TooltipProvider>{children}</TooltipProvider>
			<ToastPortal container={container ?? undefined}>
				<ToastViewport>
					<ToastList />
				</ToastViewport>
			</ToastPortal>
		</ToastProvider>
	);
}
