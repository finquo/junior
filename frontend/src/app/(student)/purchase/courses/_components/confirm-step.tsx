"use client";

import { load } from "@cashfreepayments/cashfree-js";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Alert, AlertDescription, AlertTitle } from "design/ui/alert";
import { Button } from "design/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemTitle,
} from "design/ui/item";
import { Spinner } from "design/ui/spinner";
import { type CountryCodes, formatMoney } from "utils";
import { api } from "@/hooks/api";
import type { Buyer, Check } from "./details-step";

/** What the server found for this phone and email, in plain words. */
function getWarning(check: Check) {
	if (!check.accountExists)
		return {
			title: "New account",
			description:
				"We will create your account and send the login on WhatsApp after payment.",
		};

	if (check.conflict)
		return {
			title: "Your phone and email match different accounts",
			description:
				"The courses will be added to the account with this phone number.",
		};

	if (check.matchedBy === "email")
		return {
			title: "This email already has an account",
			description:
				"The courses will be added to that account. No new account is created.",
		};

	return {
		title: "You already have an account",
		description:
			"The courses will be added to it. No new account is created.",
	};
}

/** Step 3. Last look before paying; the button creates the order and opens Cashfree. */
export function ConfirmStep({
	country,
	ids,
	buyer,
	check,
	onBack,
	onError,
}: {
	country: CountryCodes;
	ids: string[];
	buyer: Buyer;
	check: Check;
	onBack: () => void;
	onError: (message: string) => void;
}) {
	const { data: quote } = useQuery(
		api.course.quote.queryOptions({ input: { ids, country } }),
	);

	const { mutate, isPending } = useMutation(
		api.course.createOrder.mutationOptions({
			onSuccess: async (order) => {
				const cashfree = await load({ mode: order.mode });
				const result = await cashfree?.checkout({
					paymentSessionId: order.paymentSessionId,
					redirectTarget: "_self",
				});

				if (result?.error) onError(result.error.message);
			},
			onError: (error) => onError(error.message),
		}),
	);

	const warning = getWarning(check);
	const total = quote ? formatMoney(quote.amount, quote.currency) : undefined;

	return (
		<Card>
			<CardHeader>
				<CardTitle>Confirm and pay</CardTitle>
				<CardDescription>
					You pay on Cashfree's secure page. We never see your card or UPI
					details.
				</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col gap-4">
				<Alert>
					<AlertTitle>{warning.title}</AlertTitle>
					<AlertDescription>{warning.description}</AlertDescription>
				</Alert>

				<ItemGroup>
					<Item variant="neutral">
						<ItemContent>
							<ItemTitle>{buyer.name}</ItemTitle>
							<ItemDescription>
								{buyer.email} · {buyer.phoneNumber}
							</ItemDescription>
						</ItemContent>
					</Item>
					{quote?.items.map((item) => (
						<Item key={item.courseId} variant="neutral">
							<ItemContent>
								<ItemTitle>{item.name}</ItemTitle>
							</ItemContent>
							<ItemActions>
								{formatMoney(item.price, quote.currency)}
							</ItemActions>
						</Item>
					))}
					<Item variant="teal">
						<ItemContent>
							<ItemTitle>Total</ItemTitle>
						</ItemContent>
						<ItemActions>{total}</ItemActions>
					</Item>
				</ItemGroup>
			</CardContent>
			<CardFooter className="justify-between gap-3">
				<Button
					type="button"
					variant="neutral"
					disabled={isPending}
					onClick={onBack}
				>
					Back
				</Button>
				<Button
					type="button"
					variant="teal"
					disabled={isPending || !quote}
					onClick={() =>
						mutate({
							ids,
							country,
							name: buyer.name,
							email: buyer.email,
							phoneNumber: buyer.phoneNumber,
						})
					}
				>
					{isPending && <Spinner />}
					Pay {total}
				</Button>
			</CardFooter>
		</Card>
	);
}
