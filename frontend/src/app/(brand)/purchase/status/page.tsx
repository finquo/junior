"use client";

import { Button } from "design/brand/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/brand/ui/card";
import {
	Item,
	ItemContent,
	ItemDescription,
	ItemMedia,
	ItemTitle,
} from "design/brand/ui/item";
import { AlertCircle, CheckCircle2, Clock, XCircle } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/hooks/api";
import { useAuth } from "@/hooks/auth";
import { Container } from "../../_components/container";
import { LoadQuery } from "../../_components/load-query";

function StatusItem({
	icon,
	title,
	description,
}: {
	icon: React.ReactNode;
	title: string;
	description: string;
}) {
	return (
		<Item variant="primarySoft">
			<ItemMedia>{icon}</ItemMedia>
			<ItemContent>
				<ItemTitle>{title}</ItemTitle>
				<ItemDescription className="line-clamp-none">
					{description}
				</ItemDescription>
			</ItemContent>
		</Item>
	);
}

function Status({
	orderId,
	hasSession,
}: {
	orderId: string;
	hasSession: boolean;
}) {
	return (
		<LoadQuery
			label="Order"
			api={api.course.orderStatus.queryOptions({
				input: { id: orderId },
				refetchInterval: (query) =>
					query.state.data?.fulfilled ? false : 3000,
			})}
			wrapper={(children) => (
				<CardContent className="space-y-4">{children}</CardContent>
			)}
			errorWrapper={(children) => <CardContent>{children}</CardContent>}
		>
			{(order) => {
				const showLogin = hasSession || order.fulfilled || Boolean(order.role);

				const status = order.fulfilled
					? {
							icon: <CheckCircle2 className="size-5" />,
							title: "You are enrolled",
							description:
								"Your payment is confirmed and your course is ready. You can log in now.",
						}
					: order.status === "failed" || order.status === "expired"
						? {
								icon: <XCircle className="size-5" />,
								title: "Payment not completed",
								description:
									"This payment did not go through. Please try again from the courses page.",
							}
						: {
								icon: <Clock className="size-5" />,
								title: "Confirming your payment...",
								description:
									"Don't worry — you don't need to wait here. Once your payment is successful, we'll send your details on WhatsApp.",
							};

				return (
					<>
						<StatusItem {...status} />
						{showLogin && (
							<div className="flex justify-end">
								<Button
									variant="default"
									render={<Link href="/login" />}
									nativeButton={false}
								>
									Log in
								</Button>
							</div>
						)}
					</>
				);
			}}
		</LoadQuery>
	);
}

/** Where Cashfree sends the buyer back. Polls until the webhook has enrolled them. */
export default function Page() {
	const orderId = useSearchParams().get("order_id");
	const { user } = useAuth();
	const hasSession = Boolean(user);

	return (
		<Container center>
			<Card className="w-full max-w-md">
				<CardHeader>
					<CardTitle>Your purchase</CardTitle>
					<CardDescription>
						We confirm your payment with Cashfree, then enrol you.
					</CardDescription>
				</CardHeader>
				{orderId ? (
					<Status orderId={orderId} hasSession={hasSession} />
				) : (
					<>
						<CardContent>
							<StatusItem
								icon={<AlertCircle className="size-5" />}
								title="Order not found"
								description="We couldn't find an order ID in this link."
							/>
						</CardContent>
						{hasSession && (
							<CardFooter className="justify-end">
								<Button
									variant="default"
									render={<Link href="/login" />}
									nativeButton={false}
								>
									Log in
								</Button>
							</CardFooter>
						)}
					</>
				)}
			</Card>
		</Container>
	);
}
