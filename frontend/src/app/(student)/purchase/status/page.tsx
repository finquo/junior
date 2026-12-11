"use client";

import { Badge } from "design/ui/badge";
import { Button } from "design/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/hooks/api";
import { Container } from "../../_components/container";
import { LoadQuery } from "../../_components/load-query";

function Status({ orderId }: { orderId: string }) {
	return (
		<LoadQuery
			label="Order"
			api={api.course.orderStatus.queryOptions({
				input: { id: orderId },
				refetchInterval: (query) => (query.state.data?.fulfilled ? false : 3000),
			})}
		>
			{(order) => {
				if (order.fulfilled)
					return <Badge variant="teal">You are enrolled</Badge>;
				if (order.status === "failed" || order.status === "expired")
					return <Badge variant="red">Payment not completed</Badge>;
				return <Badge variant="amber">Confirming your payment...</Badge>;
			}}
		</LoadQuery>
	);
}

/** Where Cashfree sends the buyer back. Polls until the webhook has enrolled them. */
export default function Page() {
	const orderId = useSearchParams().get("order_id");

	return (
		<Container center>
			<Card className="w-full max-w-md">
				<CardHeader>
					<CardTitle>Your purchase</CardTitle>
					<CardDescription>
						We confirm your payment with Cashfree, then enrol you.
					</CardDescription>
				</CardHeader>
				<CardContent>
					{orderId && <Status orderId={orderId} />}
					{!orderId && <Badge variant="red">Order not found</Badge>}
				</CardContent>
				<CardFooter className="justify-end">
					<Button
						variant="violet"
						render={<Link href="/login" />}
						nativeButton={false}
					>
						Log in
					</Button>
				</CardFooter>
			</Card>
		</Container>
	);
}
