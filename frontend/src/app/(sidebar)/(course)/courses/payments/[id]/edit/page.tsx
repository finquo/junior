"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Loader from "@/components/loader";
import {
	Frame,
	FrameActions,
	FrameDescription,
	FrameHeader,
	FramePanel,
	FrameTitle,
} from "@/components/reui/frame";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { api } from "@/hooks/api";
import { EditCoursePaymentForm } from "../../_components/edit-form";

function EditPayment({ paymentId }: { paymentId: string }) {
	const {
		data: payment,
		isPending,
		isError,
	} = useQuery(api.core.coursePayment.get.queryOptions({ input: { id: paymentId } }));

	if (isPending) return <Loader />;

	if (isError || !payment) {
		return (
			<Alert variant="destructive">
				<AlertTitle>Payment Not Found</AlertTitle>
				<AlertDescription>
					The requested course payment could not be loaded.
				</AlertDescription>
			</Alert>
		);
	}

	return (
		<Frame>
			<FrameHeader>
				<FrameTitle>Edit Course Payment</FrameTitle>
				<FrameDescription>Update a recorded course payment</FrameDescription>
				<FrameActions>
					<Button variant="outline" size="sm" asChild>
						<Link href={`/courses/payments/${payment.id}` as "/"}>
							<ArrowLeftIcon />
							Back
						</Link>
					</Button>
				</FrameActions>
			</FrameHeader>
			<FramePanel>
				<EditCoursePaymentForm payment={payment} />
			</FramePanel>
		</Frame>
	);
}

export default function Page() {
	const id = useParams<{ id: string }>().id;
	return <EditPayment paymentId={id} />;
}
