import { MetaPixel } from "@/components/meta-pixel";
import "design/brand/globals.css";
import { Suspense } from "react";

export default function Layout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<>
			<Suspense>
				<MetaPixel />
			</Suspense>
			{children}
		</>
	);
}
