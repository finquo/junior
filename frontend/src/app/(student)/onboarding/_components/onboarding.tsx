"use client";

import { useIsMutating, useMutation } from "@tanstack/react-query";
import { Button } from "design/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "design/ui/card";
import { Spinner } from "design/ui/spinner";
import { Tabs, TabsContent } from "design/ui/tabs";
import { toast } from "design/ui/toast";
import { redirect } from "next/navigation";
import { useState } from "react";
import { api, refetchAPIs } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import {
	Timeline,
	TimelineIndicator,
	TimelineItem,
	TimelineSeparator,
	TimelineTitle,
} from "../../_components/timeline";
import { ClassForm } from "./class-form";
import { NameForm } from "./name-form";
import { SettingsForm } from "./settings-form";

type StudentData = NonNullable<API_Returns["student"]["get"]>;

const steps = ["Welcome", "Name", "Class", "Settings", "Start"] as const;
const lastStep = steps.length - 1;
const formId = "onboarding-step";

/**
 * Timeline on top drives the tabs. The button below the tabs submits the current step's
 * form (`form={formId}`); each form saves and then calls `onDone` to advance.
 * Steps 0 and 4 have no form: the button moves on, or calls
 * `student.completeOnboarding` on the last step.
 */
export function Onboarding({ student }: { student: StudentData }) {
	const [step, setStep] = useState(0);
	const [reached, setReached] = useState(0);
	const isPending = useIsMutating({ mutationKey: ["onboarding"] }) > 0;

	// Refetching `student.get` flips `student.onboarded`, which redirects below.
	// Going through the refetch means `student/layout` never sees a stale `false`.
	const { mutate: complete } = useMutation(
		api.student.completeOnboarding.mutationOptions({
			mutationKey: ["onboarding", "complete"],
			onSuccess: () => refetchAPIs([api.student.get.queryKey()]),
			onError: (error) => {
				toast.add({
					title: error.message || "Couldn't finish onboarding",
					type: "error",
				});
			},
		}),
	);

	if (student.onboarded) redirect("/student");

	const advance = () => {
		setStep(step + 1);
		setReached(Math.max(reached, step + 1));
	};

	const hasForm = step > 0 && step < lastStep;
	const label = step === lastStep ? "Start learning" : "Next";
	const buttonProps = hasForm
		? { type: "submit" as const, form: formId }
		: {
				type: "button" as const,
				onClick: () => (step === lastStep ? complete() : advance()),
			};

	return (
		<div className="flex w-full flex-col gap-6 md:max-w-2xl">
			<Timeline value={step} orientation="horizontal">
				{steps.map((title, index) => (
					<TimelineItem
						key={title}
						step={index}
						className="text-left last:w-5 last:flex-none disabled:cursor-not-allowed"
						render={
							<button
								type="button"
								aria-label={`Step ${index + 1}: ${title}`}
								aria-current={index === step ? "step" : undefined}
								disabled={index > reached || isPending}
								onClick={() => setStep(index)}
							/>
						}
					>
						<TimelineIndicator />
						{index < lastStep && <TimelineSeparator />}
						<TimelineTitle className="hidden w-max -translate-x-[calc(50%-0.625rem)] text-center text-sm md:block">
							{title}
						</TimelineTitle>
					</TimelineItem>
				))}
			</Timeline>

			<Tabs value={step}>
				<TabsContent value={0}>
					<Card>
						<CardHeader>
							<CardTitle className="text-2xl">
								Welcome to Finquo Junior
							</CardTitle>
							<CardDescription>
								Let's set up your account. It only takes a minute.
							</CardDescription>
						</CardHeader>
					</Card>
				</TabsContent>
				<TabsContent value={1}>
					<NameForm id={formId} student={student} onDone={advance} />
				</TabsContent>
				<TabsContent value={2}>
					<ClassForm id={formId} student={student} onDone={advance} />
				</TabsContent>
				<TabsContent value={3}>
					<SettingsForm id={formId} student={student} onDone={advance} />
				</TabsContent>
				<TabsContent value={4}>
					<Card variant="main">
						<CardHeader>
							<CardTitle className="text-2xl">
								Continue learning with Finquo Junior
							</CardTitle>
							<CardDescription>
								You're all set. Press Start learning to see your courses.
							</CardDescription>
						</CardHeader>
					</Card>
				</TabsContent>
			</Tabs>

			<div className="flex justify-end gap-3">
				{step > 0 && (
					<Button
						type="button"
						variant="neutral"
						disabled={isPending}
						onClick={() => setStep(step - 1)}
					>
						Previous
					</Button>
				)}
				{/* New key when the type flips: otherwise the click that moves 0 -> 1
				    lands on a button that is already `type="submit"` and saves step 1 too. */}
				<Button key={buttonProps.type} disabled={isPending} {...buttonProps}>
					{isPending && <Spinner />}
					{label}
				</Button>
			</div>
		</div>
	);
}
