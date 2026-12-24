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
import { useQueryState } from "nuqs";
import type { API_Returns } from "@/lib/api";
import { stepParser } from "./query";
import { Items } from "./summary";

/** Step 2. What the payment is for and how much. */
export function ItemsStep({
	payment,
}: {
	payment: API_Returns["customPayment"]["get"];
}) {
	const [, setStep] = useQueryState("step", stepParser);

	return (
		<Card>
			<CardHeader>
				<CardTitle>Items and amount</CardTitle>
				<CardDescription>What this payment covers.</CardDescription>
			</CardHeader>
			<CardContent>
				<Items payment={payment} />
			</CardContent>
			<CardFooter className="justify-between gap-3">
				<Button
					type="button"
					variant="outline"
					onClick={() => void setStep("details")}
				>
					Back
				</Button>
				<Button type="button" onClick={() => void setStep("confirm")}>
					Continue
				</Button>
			</CardFooter>
		</Card>
	);
}
