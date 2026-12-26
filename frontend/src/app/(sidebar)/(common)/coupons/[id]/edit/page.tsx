"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import {
	Frame,
	FrameDescription,
	FrameHeader,
	FramePanel,
	FrameTitle,
} from "@/components/reui/frame";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/hooks/api";
import { CouponForm } from "../../_components/form";

export default function Page() {
	const { id } = useParams<{ id: string }>();
	const { data: coupon } = useQuery(
		api.core.coupon.get.queryOptions({ input: { id } }),
	);

	return (
		<Frame>
			<FrameHeader>
				<FrameTitle>Edit Coupon</FrameTitle>
				<FrameDescription>{coupon?.code}</FrameDescription>
			</FrameHeader>
			<FramePanel className="columns-1 gap-4 space-y-4 *:break-inside-avoid md:columns-2 [&>form]:space-y-4">
				{coupon ? <CouponForm coupon={coupon} /> : <Spinner />}
			</FramePanel>
		</Frame>
	);
}
