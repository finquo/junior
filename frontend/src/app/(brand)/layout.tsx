import { GoogleAnalytics } from "@next/third-parties/google";
import { MetaPixel } from "@/components/meta-pixel";
import { MicrosoftClarity } from "@/lib/clarity";
import "design/brand/globals.css";
import { Suspense } from "react";

const CLARITY_PROJECT_ID = "zy28rfe4hj";
const GA_MEASUREMENT_ID = "GTM-PVFF93CZ";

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
			{CLARITY_PROJECT_ID && (
				<MicrosoftClarity projectId={CLARITY_PROJECT_ID} />
			)}
			{GA_MEASUREMENT_ID && <GoogleAnalytics gaId={GA_MEASUREMENT_ID} />}
			{children}
		</>
	);
}
