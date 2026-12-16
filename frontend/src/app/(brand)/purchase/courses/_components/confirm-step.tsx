"use client";

import { load } from "@cashfreepayments/cashfree-js";
import { useMutation, useQuery } from "@tanstack/react-query";
import { DEFAULT_PURCHASE_EXPIRY_LABEL } from "backend/config";
import { Alert, AlertDescription, AlertTitle } from "design/brand/ui/alert";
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
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemTitle,
} from "design/brand/ui/item";
import { Loader2Icon } from "lucide-react";
import { parseAsString, useQueryState } from "nuqs";
import { formatMoney, resolveCountryCode } from "utils";
import { api } from "@/hooks/api";
import { trackMetaEvent } from "@/lib/meta";
import type { Check } from "./details-step";
import { idsParser, stepParser } from "./query";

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
		description: "The courses will be added to it. No new account is created.",
	};
}

/** Step 3. Last look before paying; the button creates the order and opens Cashfree. */
export function ConfirmStep({
	check,
	onError,
}: {
	check: Check;
	onError: (message: string) => void;
}) {
	const [countryParam] = useQueryState(
		"country",
		parseAsString.withDefault(""),
	);
	const [ids] = useQueryState("ids", idsParser);
	const [, setStep] = useQueryState("step", stepParser);
	const [name] = useQueryState("name", parseAsString.withDefault(""));
	const [email] = useQueryState("email", parseAsString.withDefault(""));
	const [phoneNumber] = useQueryState("phone", parseAsString.withDefault(""));
	const country = resolveCountryCode(countryParam);

	const { data: quote } = useQuery({
		...api.course.quote.queryOptions({
			input: { ids, country: country ?? "IN" },
		}),
		enabled: !!country,
	});

	const { mutate, isPending } = useMutation(
		api.course.createOrder.mutationOptions({
			onSuccess: async (order) => {
				trackMetaEvent("AddPaymentInfo", {
					customData: {
						value: quote?.amount,
						currency: quote?.currency,
						contentIds: ids,
						orderId: order.orderId,
					},
					userData: {
						name,
						email,
						phone: phoneNumber,
					},
				});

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

	if (!country) return null;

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
					<Item variant="surface">
						<ItemContent>
							<ItemTitle>{name}</ItemTitle>
							<ItemDescription>
								{email} · {phoneNumber}
							</ItemDescription>
						</ItemContent>
					</Item>
					{quote?.items.map((item) => (
						<Item key={item.courseId} variant="surface">
							<ItemContent>
								<ItemTitle>{item.name}</ItemTitle>
							</ItemContent>
							<ItemActions>
								{formatMoney(item.price, quote.currency)}
							</ItemActions>
						</Item>
					))}
					<Item variant="primarySoft">
						<ItemContent>
							<ItemTitle>Total</ItemTitle>
							<ItemDescription className="opacity-80">
								Includes {DEFAULT_PURCHASE_EXPIRY_LABEL.toLowerCase()} of course
								access from this purchase.
							</ItemDescription>
						</ItemContent>
						<ItemActions className="font-semibold">{total}</ItemActions>
					</Item>
				</ItemGroup>
			</CardContent>
			<CardFooter className="justify-between gap-3">
				<Button
					type="button"
					variant="outline"
					disabled={isPending}
					onClick={() => void setStep("details")}
				>
					Back
				</Button>
				<Button
					type="button"
					disabled={isPending || !quote}
					onClick={() =>
						mutate({
							ids,
							country,
							name,
							email,
							phoneNumber,
						})
					}
				>
					{isPending && <Loader2Icon className="size-4 animate-spin" />}
					Pay {total}
				</Button>
			</CardFooter>
		</Card>
	);
}
