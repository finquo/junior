"use client";

import { generateDefaultPassword } from "backend/config";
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
import {
	AlertCircle,
	CheckCircle2,
	Clock,
	Loader2Icon,
	MailCheck,
	XCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { api } from "@/hooks/api";
import { useAuth } from "@/hooks/auth";
import { MutationButton } from "@/hooks/button";
import { authClient } from "@/lib/auth";
import { trackMetaEventOnce } from "@/lib/meta";
import { Container } from "../../../_components/container";
import { LoadQuery } from "../../../_components/load-query";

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

function NewAccountContinueButton({
	name,
	email,
	phoneNumber,
	loginHref,
}: {
	name: string;
	email: string;
	phoneNumber: string;
	loginHref: string;
}) {
	const router = useRouter();

	return (
		<MutationButton
			api={{
				mutationKey: ["purchase-auto-login", email],
				mutationFn: async () => {
					const password = generateDefaultPassword({
						name,
						email,
						number: phoneNumber,
					});
					const { data, error } = await authClient.signIn.email({
						email,
						password,
						callbackURL: "/me",
					});
					if (error) {
						router.push(loginHref as "/");
						return null;
					}
					return data;
				},
			}}
			isPending={
				<Button disabled>
					<Loader2Icon className="animate-spin" />
					Signing in...
				</Button>
			}
			isSuccess={
				<Button disabled>
					<Loader2Icon className="animate-spin" />
					Redirecting...
				</Button>
			}
			isError={null}
			mutate={(mutate) => (
				<Button onClick={() => mutate()}>Account created, Continue</Button>
			)}
			reTry={(mutate) => (
				<Button variant="outline" onClick={() => mutate()}>
					Error! Try Again
				</Button>
			)}
		/>
	);
}

function PurchaseTracker({
	orderId,
	fulfilled,
	isNew,
	amount,
	currency,
	courseIds,
	name,
	email,
	phoneNumber,
}: {
	orderId: string;
	fulfilled: boolean;
	isNew: boolean;
	amount: number;
	currency: string;
	courseIds: string[];
	name: string;
	email: string;
	phoneNumber: string;
}) {
	useEffect(() => {
		if (!fulfilled) return;

		trackMetaEventOnce(`finquo_meta_purchase_${orderId}`, "Purchase", {
			eventId: `purchase_${orderId}`,
			customData: {
				value: amount,
				currency,
				contentIds: courseIds,
				orderId,
			},
			userData: {
				name,
				email,
				phone: phoneNumber,
			},
		});

		if (isNew) {
			trackMetaEventOnce(`finquo_meta_reg_${orderId}`, "CompleteRegistration", {
				eventId: `reg_${orderId}`,
				customData: {
					value: amount,
					currency,
					contentIds: courseIds,
					orderId,
				},
				userData: {
					name,
					email,
					phone: phoneNumber,
				},
			});
		}
	}, [
		fulfilled,
		orderId,
		isNew,
		amount,
		currency,
		courseIds,
		name,
		email,
		phoneNumber,
	]);

	return null;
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
			label="Payment"
			api={api.customPayment.orderStatus.queryOptions({
				input: { id: orderId },
				refetchInterval: (query) => {
					const data = query.state.data;
					if (!data) return 3000;
					return data.fulfilled ||
						data.status === "failed" ||
						data.status === "expired"
						? false
						: 3000;
				},
			})}
			wrapper={(children) => (
				<CardContent className="space-y-4">{children}</CardContent>
			)}
			errorWrapper={(children) => <CardContent>{children}</CardContent>}
		>
			{(order) => {
				const status = order.fulfilled
					? {
							icon: <CheckCircle2 className="size-5" />,
							title: order.needsAccount
								? "You are enrolled"
								: "Payment received",
							description: order.needsAccount
								? "Your payment is confirmed and your course is ready."
								: "Your payment is confirmed. Receipt has been shared on WhatsApp and email.",
						}
					: order.status === "failed" || order.status === "expired"
						? {
								icon: <XCircle className="size-5" />,
								title: "Payment not completed",
								description:
									"This payment did not go through. You can try again from the payment link.",
							}
						: {
								icon: <Clock className="size-5" />,
								title: "Confirming your payment...",
								description:
									"Don't worry — you don't need to wait here. Once your payment is successful, confirmation will be shared on your WhatsApp & email.",
							};

				const loginHref =
					order.matchedBy === "phone"
						? `/login?tab=phone&phoneNumber=${encodeURIComponent(order.phoneNumber)}`
						: `/login?tab=email&email=${encodeURIComponent(order.email)}`;

				let action: React.ReactNode = null;
				if (order.fulfilled && order.needsAccount) {
					if (hasSession) {
						action = (
							<Button render={<Link href="/me" />} nativeButton={false}>
								Continue
							</Button>
						);
					} else if (order.isNew) {
						action = (
							<NewAccountContinueButton
								name={order.name}
								email={order.email}
								phoneNumber={order.phoneNumber}
								loginHref={loginHref}
							/>
						);
					} else {
						action = (
							<Button
								render={<Link href={loginHref as "/"} />}
								nativeButton={false}
							>
								Course added, continue
							</Button>
						);
					}
				} else if (order.status === "failed") {
					action = (
						<Button
							render={<Link href={`/payment/custom/${orderId}` as "/"} />}
							nativeButton={false}
						>
							Try again
						</Button>
					);
				}

				return (
					<>
						<PurchaseTracker
							orderId={orderId}
							fulfilled={order.fulfilled}
							isNew={order.isNew}
							amount={order.amount}
							currency={order.currency}
							courseIds={order.courseIds}
							name={order.name}
							email={order.email}
							phoneNumber={order.phoneNumber}
						/>
						<StatusItem {...status} />
						{order.fulfilled && order.needsAccount && (
							<Item variant="amber">
								<ItemMedia>
									<MailCheck className="size-5" />
								</ItemMedia>
								<ItemContent>
									<ItemTitle>
										Credentials are shared via WhatsApp and email
									</ItemTitle>
								</ItemContent>
							</Item>
						)}
						{action && <div className="flex justify-end">{action}</div>}
					</>
				);
			}}
		</LoadQuery>
	);
}

/** Where Cashfree sends the buyer back after a custom payment link. */
export default function Page() {
	const orderId = useSearchParams().get("order_id");
	const { user } = useAuth();
	const hasSession = Boolean(user);

	return (
		<Container center>
			<Card className="w-full max-w-md">
				<CardHeader>
					<CardTitle>Your payment</CardTitle>
					<CardDescription>
						We confirm your payment with Cashfree.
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
