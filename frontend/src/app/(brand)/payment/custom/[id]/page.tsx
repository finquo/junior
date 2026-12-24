"use client";

import { buyerZod } from "backend/config";
import { format } from "date-fns";
import { Alert, AlertDescription, AlertTitle } from "design/brand/ui/alert";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/brand/ui/card";
import { Tabs, TabsContent } from "design/ui/tabs";
import { WalletIcon } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { parseAsString, useQueryState } from "nuqs";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { Container } from "../../../_components/container";
import { LoadQuery } from "../../../_components/load-query";
import {
	Timeline,
	TimelineIndicator,
	TimelineItem,
	TimelineSeparator,
	TimelineTitle,
} from "../../../_components/timeline";
import { ConfirmStep } from "./_components/confirm-step";
import { DetailsStep } from "./_components/details-step";
import { ItemsStep } from "./_components/items-step";
import { stepParser } from "./_components/query";
import { Summary } from "./_components/summary";

type Step = "details" | "items" | "confirm";

const steps = ["Details", "Items", "Confirm"] as const;
const stepIndex: Record<Step, number> = { details: 0, items: 1, confirm: 2 };

function Steps({ payment }: { payment: API_Returns["customPayment"]["get"] }) {
	const [step] = useQueryState("step", stepParser);
	const [name] = useQueryState("name", parseAsString.withDefault(""));
	const [email] = useQueryState("email", parseAsString.withDefault(""));
	const [phoneNumber] = useQueryState("phone", parseAsString.withDefault(""));

	const buyer = {
		name: payment.name ?? (name || undefined),
		email: payment.email ?? (email || undefined),
		phoneNumber: payment.phoneNumber ?? (phoneNumber || undefined),
	};
	const complete = buyerZod.safeParse(buyer).success;

	// Everything filled: skip straight to the items. Missing details always come first.
	const fallback: Step = complete ? "items" : "details";
	const activeStep: Step = !complete ? "details" : (step ?? fallback);

	return (
		<>
			<Timeline value={stepIndex[activeStep]} orientation="horizontal">
				{steps.map((title, index) => (
					<TimelineItem
						key={title}
						step={index}
						className="text-left last:w-5 last:flex-none"
					>
						<TimelineIndicator />
						{index < steps.length - 1 && <TimelineSeparator />}
						<TimelineTitle className="hidden w-max -translate-x-[calc(50%-0.625rem)] text-center text-sm md:block">
							{title}
						</TimelineTitle>
					</TimelineItem>
				))}
			</Timeline>

			<Tabs value={activeStep}>
				<TabsContent value="details">
					<DetailsStep payment={payment} />
				</TabsContent>
				<TabsContent value="items">
					<ItemsStep payment={payment} />
				</TabsContent>
				<TabsContent value="confirm">
					<ConfirmStep payment={payment} buyer={buyer} />
				</TabsContent>
			</Tabs>
		</>
	);
}

export default function Page() {
	const id = useParams<{ id: string }>().id;
	const returned = useSearchParams().get("returned") === "1";

	return (
		<Container className="mx-auto max-w-2xl space-y-6">
			<header className="flex items-start gap-3">
				<div className="flex size-10 shrink-0 items-center justify-center rounded-brand-sm bg-brand-primary-soft text-brand-primary">
					<WalletIcon className="size-5" />
				</div>
				<div className="space-y-0.5">
					<h1 className="font-semibold text-brand-ink text-xl tracking-tight">
						Payment
					</h1>
					<p className="text-brand-muted text-sm">
						Check your details and pay securely.
					</p>
				</div>
			</header>

			<LoadQuery
				label="Payment"
				api={{
					...api.customPayment.get.queryOptions({ input: { id } }),
					// Back from Cashfree: poll until the webhook marks it paid.
					refetchInterval: (query) =>
						returned && query.state.data?.status === "pending" ? 3000 : false,
				}}
			>
				{(payment) => {
					const done = payment.status === "paid";
					const closed = payment.status === "expired";
					const expiry =
						payment.expiresAt && !done && !closed
							? `Pay before ${format(new Date(payment.expiresAt), "MMM d, yyyy h:mm a")}`
							: undefined;

					if (done || closed) {
						return (
							<Card>
								<CardHeader>
									<CardTitle>Payment</CardTitle>
									<CardDescription>Summary of this payment.</CardDescription>
								</CardHeader>
								<CardContent className="flex flex-col gap-4">
									{done && (
										<Alert>
											<AlertTitle>Payment received</AlertTitle>
											<AlertDescription>
												Thank you. This link is done.
											</AlertDescription>
										</Alert>
									)}
									{closed && (
										<Alert variant="warning">
											<AlertTitle>This link has expired</AlertTitle>
											<AlertDescription>
												Ask for a new payment link.
											</AlertDescription>
										</Alert>
									)}
									<Summary
										payment={payment}
										buyer={{
											name: payment.name ?? undefined,
											email: payment.email ?? undefined,
											phoneNumber: payment.phoneNumber ?? undefined,
										}}
									/>
								</CardContent>
							</Card>
						);
					}

					return (
						<>
							{expiry && (
								<Alert>
									<AlertTitle>{expiry}</AlertTitle>
								</Alert>
							)}
							{payment.status === "failed" && (
								<Alert variant="warning">
									<AlertTitle>The last payment did not go through</AlertTitle>
									<AlertDescription>You can try again.</AlertDescription>
								</Alert>
							)}
							<Steps payment={payment} />
						</>
					);
				}}
			</LoadQuery>

			<footer className="flex flex-wrap items-center justify-between gap-2 pt-2 text-brand-muted text-xs">
				<span>© 2026 FinQuo Versity And Edutech Private Limited</span>
				<Link
					href="/policy"
					className="underline underline-offset-4 hover:text-brand-ink"
				>
					Terms, privacy &amp; refund policy
				</Link>
			</footer>
		</Container>
	);
}
