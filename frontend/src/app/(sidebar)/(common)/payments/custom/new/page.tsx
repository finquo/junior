"use client";

import {
	Frame,
	FrameDescription,
	FrameHeader,
	FramePanel,
	FrameTitle,
} from "@/components/reui/frame";
import { CustomPaymentForm } from "../_components/form";

export default function Page() {
	return (
		<Frame>
			<FrameHeader>
				<FrameTitle>New Payment Link</FrameTitle>
				<FrameDescription>
					Create a link anyone can open to pay a custom amount
				</FrameDescription>
			</FrameHeader>
			<FramePanel className="columns-1 gap-4 space-y-4 *:break-inside-avoid md:columns-2 [&>form]:space-y-4">
				<CustomPaymentForm />
			</FramePanel>
		</Frame>
	);
}
