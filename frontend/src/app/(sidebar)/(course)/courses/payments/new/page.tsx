"use client";

import {
	Frame,
	FrameDescription,
	FrameHeader,
	FramePanel,
	FrameTitle,
} from "@/components/reui/frame";
import { NewCoursePaymentForm } from "../_components/new-form";

export default function Page() {
	return (
		<Frame>
			<FrameHeader>
				<FrameTitle>Record Course Payment</FrameTitle>
				<FrameDescription>
					Log an offline payment received against a student's course fee
				</FrameDescription>
			</FrameHeader>
			<FramePanel>
				<NewCoursePaymentForm />
			</FramePanel>
		</Frame>
	);
}
