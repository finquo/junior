"use client";

import { load } from "@cashfreepayments/cashfree-js";
import { useMutation } from "@tanstack/react-query";
import { Button } from "design/brand/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/brand/ui/card";
import { toast } from "design/ui/toast";
import { Loader2Icon } from "lucide-react";
import { useQueryState } from "nuqs";
import { formatMoney } from "utils";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { stepParser } from "./query";
import { Summary } from "./summary";

/** Step 3. Last look before paying; the button saves the details and opens Cashfree. */
export function ConfirmStep({
	payment,
	buyer,
}: {
	payment: API_Returns["customPayment"]["get"];
	buyer: { name?: string; email?: string; phoneNumber?: string };
}) {
	const [, setStep] = useQueryState("step", stepParser);

	const { mutate, isPending } = useMutation(
		api.customPayment.pay.mutationOptions({
			onSuccess: async (order) => {
				const cashfree = await load({ mode: order.mode });
				const result = await cashfree?.checkout({
					paymentSessionId: order.paymentSessionId,
					redirectTarget: "_self",
				});

				if (result?.error)
					toast.add({ title: result.error.message, type: "error" });
			},
			onError: (error) => {
				toast.add({
					title: error.message || "Couldn't start the payment",
					type: "error",
				});
			},
		}),
	);

	return (
		<Card>
			<CardHeader>
				<CardTitle>Confirm and pay</CardTitle>
				<CardDescription>
					You pay on Cashfree's secure page. We never see your card or UPI
					details.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<Summary payment={payment} buyer={buyer} />
			</CardContent>
			<CardFooter className="justify-between gap-3">
				<Button
					type="button"
					variant="outline"
					disabled={isPending}
					onClick={() => void setStep("items")}
				>
					Back
				</Button>
				<Button
					type="button"
					disabled={isPending}
					onClick={() => mutate({ id: payment.id, ...buyer })}
				>
					{isPending && <Loader2Icon className="size-4 animate-spin" />}
					Pay {formatMoney(payment.amount, payment.currency)}
				</Button>
			</CardFooter>
		</Card>
	);
}
