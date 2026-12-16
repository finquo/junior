"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect, useRef } from "react";

export function MetaPixel() {
	const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID;
	const pathname = usePathname();
	const initialized = useRef(false);

	useEffect(() => {
		if (!pixelId) return;
		if (!initialized.current) {
			initialized.current = true;
			return;
		}
		window.fbq?.("track", "PageView");
	}, [pathname, pixelId]);

	if (!pixelId) return null;

	return (
		<Script id="meta-pixel" strategy="afterInteractive">
			{`!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${pixelId}');
fbq('track', 'PageView');`}
		</Script>
	);
}
