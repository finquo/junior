"use client";

import { useParams } from "next/navigation";
import { api } from "@/hooks/api";
import { LoadQuery } from "@/hooks/load";
import { PurchaseOrderDetail } from "../_components/detail";

export default function Page() {
	const id = useParams<{ id: string }>().id;

	return (
		<LoadQuery
			label="Course Payment"
			api={api.core.purchaseOrder.get.queryOptions({ input: { id } })}
		>
			{(order) => <PurchaseOrderDetail order={order} />}
		</LoadQuery>
	);
}
