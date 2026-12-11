"use client";

import { Card, CardDescription, CardHeader, CardTitle } from "design/ui/card";
import { Tabs, TabsContent } from "design/ui/tabs";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { type CountryCodes, resolveCountryCode } from "utils";
import { Container } from "../../_components/container";
import {
	Timeline,
	TimelineIndicator,
	TimelineItem,
	TimelineSeparator,
	TimelineTitle,
} from "../../_components/timeline";
import { ConfirmStep } from "./_components/confirm-step";
import { type Buyer, type Check, DetailsStep } from "./_components/details-step";
import { ErrorStep } from "./_components/error-step";
import { ItemsStep } from "./_components/items-step";

type Step = "items" | "details" | "confirm" | "error";

const steps = ["Courses", "Details", "Confirm"] as const;
const stepIndex: Record<Step, number> = {
	items: 0,
	details: 1,
	confirm: 2,
	error: 2,
};

function Purchase({
	country,
	initialIds,
}: {
	country: CountryCodes;
	initialIds: string[];
}) {
	const [step, setStep] = useState<Step>("items");
	const [ids, setIds] = useState(initialIds);
	const [buyer, setBuyer] = useState<Buyer>();
	const [check, setCheck] = useState<Check>();
	const [message, setMessage] = useState<string>();

	const backFromError = () => {
		const owns = !!check?.purchased.length;
		const target: Step = check?.staff ? "details" : owns ? "items" : "confirm";

		setMessage(undefined);
		setStep(target);
	};

	return (
		<Container className="mx-auto max-w-2xl">
			<div className="flex flex-col gap-6">
				<Timeline value={stepIndex[step]} orientation="horizontal">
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

				<Tabs value={step}>
					<TabsContent value="items">
						<ItemsStep
							country={country}
							ids={ids}
							setIds={(next) => {
								setIds(next);
								setCheck(undefined);
							}}
							onNext={() => setStep("details")}
						/>
					</TabsContent>
					<TabsContent value="details">
						<DetailsStep
							ids={ids}
							buyer={buyer}
							onBack={() => setStep("items")}
							onDone={(nextBuyer, nextCheck) => {
								const blocked = nextCheck.staff || nextCheck.purchased.length > 0;

								setBuyer(nextBuyer);
								setCheck(nextCheck);
								setStep(blocked ? "error" : "confirm");
							}}
						/>
					</TabsContent>
					<TabsContent value="confirm">
						{buyer && check && (
							<ConfirmStep
								country={country}
								ids={ids}
								buyer={buyer}
								check={check}
								onBack={() => setStep("details")}
								onError={(nextMessage) => {
									setMessage(nextMessage);
									setStep("error");
								}}
							/>
						)}
					</TabsContent>
					<TabsContent value="error">
						<ErrorStep
							country={country}
							ids={ids}
							check={check}
							message={message}
							onBack={backFromError}
						/>
					</TabsContent>
				</Tabs>
			</div>
		</Container>
	);
}

export default function Page() {
	const searchParams = useSearchParams();
	const country = resolveCountryCode(searchParams.get("country"));
	const ids = searchParams.getAll("ids");

	if (!country || ids.length === 0) {
		return (
			<Container className="mx-auto max-w-2xl">
				<Card>
					<CardHeader>
						<CardTitle>This link is incomplete</CardTitle>
						<CardDescription>
							Open the purchase link again. It needs a country and at least one
							course.
						</CardDescription>
					</CardHeader>
				</Card>
			</Container>
		);
	}

	return <Purchase country={country} initialIds={ids} />;
}
