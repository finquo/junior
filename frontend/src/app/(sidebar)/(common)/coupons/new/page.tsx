"use client";

import {
	Frame,
	FrameDescription,
	FrameHeader,
	FramePanel,
	FrameTitle,
} from "@/components/reui/frame";
import { CouponForm } from "../_components/form";

export default function Page() {
	return (
		<Frame>
			<FrameHeader>
				<FrameTitle>New Coupon</FrameTitle>
				<FrameDescription>
					A percentage off course purchases, with optional files sent to the
					buyer by email and on WhatsApp
				</FrameDescription>
			</FrameHeader>
			<FramePanel className="columns-1 gap-4 space-y-4 *:break-inside-avoid md:columns-2 [&>form]:space-y-4">
				<CouponForm />
			</FramePanel>
		</Frame>
	);
}
