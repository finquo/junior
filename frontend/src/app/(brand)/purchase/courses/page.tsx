"use client";

import { AllowedCurrencies } from "backend/config";
import { Button } from "design/brand/ui/button";
import { Tabs, TabsContent } from "design/ui/tabs";
import { ArrowLeftIcon, ShoppingBagIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { parseAsString, useQueryState } from "nuqs";
import { useEffect, useState } from "react";
import {
	captureMetaAttribution,
	hasMetaAttribution,
	trackMetaEventOnce,
} from "@/lib/meta";
import { Container } from "../../_components/container";
import {
	Timeline,
	TimelineIndicator,
	TimelineItem,
	TimelineSeparator,
	TimelineTitle,
} from "../../_components/timeline";
import { ConfirmStep } from "./_components/confirm-step";
import { CurrencyStep } from "./_components/currency-step";
import { type Check, DetailsStep } from "./_components/details-step";
import { ErrorStep } from "./_components/error-step";
import { ItemsStep } from "./_components/items-step";
import { couponParser, idsParser, stepParser } from "./_components/query";

type Step = "currency" | "items" | "details" | "confirm" | "error";

const steps = ["Currency", "Courses", "Details", "Confirm"] as const;
const stepIndex: Record<Step, number> = {
	currency: 0,
	items: 1,
	details: 2,
	confirm: 3,
	error: 3,
};

export default function Page() {
	const searchParams = useSearchParams();
	const [ids] = useQueryState("ids", idsParser);
	const [currencyParam] = useQueryState(
		"currency",
		parseAsString.withDefault(""),
	);
	const [step, setStep] = useQueryState("step", stepParser);
	const [coupon, setCoupon] = useQueryState("coupon", couponParser);
	const [upperCoupon, setUpperCoupon] = useQueryState("COUPON", couponParser);
	const [check, setCheck] = useState<Check>();
	const [message, setMessage] = useState<string>();

	useEffect(() => {
		if (!upperCoupon) return;
		void setUpperCoupon("");
		if (!coupon) void setCoupon(upperCoupon);
	}, [coupon, upperCoupon, setCoupon, setUpperCoupon]);

	useEffect(() => {
		captureMetaAttribution(searchParams);
		if (!hasMetaAttribution()) return;
		trackMetaEventOnce("finquo_meta_initiate_checkout", "InitiateCheckout", {
			customData: ids.length ? { contentIds: ids } : undefined,
		});
	}, [searchParams, ids]);

	const currency = AllowedCurrencies.find(
		(code) => code === currencyParam.toUpperCase(),
	);
	const activeStep: Step = !currency
		? "currency"
		: step === null
			? "items"
			: step === "confirm" && !check
				? "details"
				: step === "error" && !message && !check
					? "items"
					: step;

	const backFromError = () => {
		const owns = !!check?.purchased.length;
		const target: Step = check?.staff ? "details" : owns ? "items" : "confirm";

		setMessage(undefined);
		void setStep(target);
	};

	return (
		<Container className="mx-auto max-w-2xl space-y-6">
			<header className="flex flex-col items-start gap-3">
				<Button
					variant="outline"
					size="xs"
					render={<a href="https://courses.finquo.ai" />}
					nativeButton={false}
				>
					<ArrowLeftIcon />
					Back
				</Button>
				<div className="flex items-start gap-3">
					<div className="flex size-10 shrink-0 items-center justify-center rounded-brand-sm bg-brand-primary-soft text-brand-primary">
						<ShoppingBagIcon className="size-5" />
					</div>
					<div className="space-y-0.5">
						<h1 className="font-semibold text-brand-ink text-xl tracking-tight">
							Course Checkout
						</h1>
						<p className="text-brand-muted text-sm">
							Review your cart, enter your details, and complete your purchase.
						</p>
					</div>
				</div>
			</header>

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
				<TabsContent value="currency">
					<CurrencyStep />
				</TabsContent>
				<TabsContent value="items">
					<ItemsStep />
				</TabsContent>
				<TabsContent value="details">
					<DetailsStep
						onDone={(nextCheck) => {
							const blocked = nextCheck.staff || nextCheck.purchased.length > 0;

							setCheck(nextCheck);
							void setStep(blocked ? "error" : "confirm");
						}}
					/>
				</TabsContent>
				<TabsContent value="confirm">
					{check && (
						<ConfirmStep
							check={check}
							onError={(nextMessage) => {
								setMessage(nextMessage);
								void setStep("error");
							}}
						/>
					)}
				</TabsContent>
				<TabsContent value="error">
					<ErrorStep check={check} message={message} onBack={backFromError} />
				</TabsContent>
			</Tabs>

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
