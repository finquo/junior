"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import { FeedbackTypeZod, InsertFeedbackSchema } from "backend/db";
import { Button } from "design/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "design/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "design/ui/field";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "design/ui/select";
import { Spinner } from "design/ui/spinner";
import { Textarea } from "design/ui/textarea";
import { toast } from "design/ui/toast";
import { CheckIcon } from "lucide-react";
import { useState } from "react";
import type { z } from "zod";
import { api } from "@/hooks/api";
import { useAuth } from "@/hooks/auth";
import type { GetFormZod } from "@/lib/utils";

/** Neo copy of `@/components/custom/feedback-dialog` for the student area. */

const feedbackSchema = InsertFeedbackSchema.pick({ content: true, type: true });

type FeedbackType = z.infer<typeof feedbackSchema>["type"];

const feedbackLabels: Record<(typeof FeedbackTypeZod.options)[number], string> =
	{
		join: "About calls",
		course: "About courses and videos",
		dashboard: "Dashboard or Pages",
		media: "Audio or Video",
		bug: "Bug or Error",
		confusion: "Something is unclear",
		suggestion: "Suggestions & Recommendations",
	};

export function FeedbackDialog({
	type,
	reference,
	children,
}: {
	type: FeedbackType;
	reference?: string;
	children: React.ReactElement;
}) {
	const { data: user } = useAuth();
	const [open, setOpen] = useState(false);
	const isStudent = user?.role === "student";

	const { data: program, isPending: isProgramPending } = useQuery({
		...api.student.getProgram.queryOptions(),
		enabled: isStudent,
	});
	const { data: courses = [], isPending: isCoursesPending } = useQuery({
		...api.student.getCourses.queryOptions(),
		enabled: isStudent,
	});

	const hasProgram = Boolean(program);
	const hasCourses = courses.length > 0;
	const availableOptions = FeedbackTypeZod.options.filter((option) => {
		if (option === "join" && isStudent && !hasProgram) {
			return isProgramPending && type === "join";
		}
		if (option === "course") {
			return (
				isStudent && (hasCourses || (isCoursesPending && type === "course"))
			);
		}
		return true;
	});
	const feedbackItems = availableOptions.map((option) => ({
		value: option,
		label: feedbackLabels[option],
	}));

	const addFeedback = useMutation(
		api.feedback.addFeedback.mutationOptions({
			onSuccess: () => {
				toast.add({ title: "Thanks for the feedback", type: "success" });
				setOpen(false);
			},
			onError: (error) =>
				toast.add({
					title: error.message || "Could not send feedback",
					type: "error",
				}),
		}),
	);

	const form = useForm({
		defaultValues: { type } as Partial<z.infer<typeof feedbackSchema>>,
		validators: {
			onSubmit: feedbackSchema as GetFormZod<typeof feedbackSchema>,
		},
		onSubmit: async ({ value }) => {
			if (!value.content || !value.type) return;

			await addFeedback.mutateAsync({
				content: value.content,
				type: value.type,
				ref: reference,
				userId: user?.id,
			});
		},
	});

	function handleOpenChange(next: boolean) {
		setOpen(next);
		if (next) {
			const defaultType = availableOptions.includes(type)
				? type
				: (availableOptions[0] ?? "dashboard");
			form.reset({ type: defaultType });
		}
	}

	const submitIcon = addFeedback.isPending ? <Spinner /> : <CheckIcon />;

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogTrigger render={children} />
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Send feedback</DialogTitle>
					<DialogDescription>
						Tell us what went wrong, or what we could do better.
					</DialogDescription>
				</DialogHeader>
				<form
					onSubmit={(event) => {
						event.preventDefault();
						event.stopPropagation();
						form.handleSubmit();
					}}
				>
					<FieldGroup>
						<form.Field
							name="type"
							children={(field) => {
								const isInvalid =
									field.state.meta.isTouched && !field.state.meta.isValid;

								return (
									<Field data-invalid={isInvalid}>
										<FieldLabel htmlFor={field.name}>Type</FieldLabel>
										<Select
											items={feedbackItems}
											value={field.state.value}
											onValueChange={(value) =>
												field.handleChange(value as FeedbackType)
											}
											disabled={addFeedback.isPending}
										>
											<SelectTrigger
												id={field.name}
												className="w-full min-w-[200px]"
												aria-invalid={isInvalid}
											>
												<SelectValue placeholder="Select type" />
											</SelectTrigger>
											<SelectContent>
												<SelectGroup>
													{feedbackItems.map((item) => (
														<SelectItem key={item.value} value={item.value}>
															{item.label}
														</SelectItem>
													))}
												</SelectGroup>
											</SelectContent>
										</Select>
										{isInvalid && (
											<FieldError
												errors={field.state.meta.errors.map((error) =>
													typeof error === "string"
														? { message: error }
														: error,
												)}
											/>
										)}
									</Field>
								);
							}}
						/>
						<form.Field
							name="content"
							children={(field) => {
								const isInvalid =
									field.state.meta.isTouched && !field.state.meta.isValid;

								return (
									<Field data-invalid={isInvalid}>
										<FieldLabel htmlFor={field.name}>What happened?</FieldLabel>
										<Textarea
											id={field.name}
											name={field.name}
											placeholder="Describe the issue or your suggestion..."
											value={field.state.value}
											onBlur={field.handleBlur}
											onChange={(event) =>
												field.handleChange(event.target.value)
											}
											aria-invalid={isInvalid}
											disabled={addFeedback.isPending}
										/>
										{isInvalid && (
											<FieldError
												errors={field.state.meta.errors.map((error) =>
													typeof error === "string"
														? { message: error }
														: error,
												)}
											/>
										)}
									</Field>
								);
							}}
						/>

						<DialogFooter>
							<Button
								type="button"
								variant="neutral"
								onClick={() => setOpen(false)}
								disabled={addFeedback.isPending}
							>
								Cancel
							</Button>
							<Button type="submit" disabled={addFeedback.isPending}>
								{submitIcon}
								Send feedback
							</Button>
						</DialogFooter>
					</FieldGroup>
				</form>
			</DialogContent>
		</Dialog>
	);
}
