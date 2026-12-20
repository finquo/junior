"use client";

import {
	Frame,
	FrameDescription,
	FrameHeader,
	FramePanel,
	FrameTitle,
} from "@/components/reui/frame";
import { StudentCoursePaymentForm } from "./_components/form";

export default function Page() {
	return (
		<Frame>
			<FrameHeader>
				<FrameTitle>Student Course Fee</FrameTitle>
				<FrameDescription>
					Update the total amount and remaining balance for a student&apos;s
					course
				</FrameDescription>
			</FrameHeader>
			<FramePanel>
				<StudentCoursePaymentForm />
			</FramePanel>
		</Frame>
	);
}
