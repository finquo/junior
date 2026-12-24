"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { SaveIcon } from "lucide-react";
import { useState } from "react";
import { sileo as toast } from "sileo";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import {
	Field,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { api, refetchAPIs } from "@/hooks/api";
import type { GetFormZod } from "@/lib/utils";

const meetingLinkSchema = z.object({
	meetingLink: z
		.string()
		.trim()
		.min(1, "Meeting link is required")
		.pipe(
			z.url({
				protocol: /^https?$/,
				error: "Enter a valid link starting with https://",
			}),
		),
});

function EditMeetingLinkForm({
	slotId,
	meetingLink,
	onDone,
}: {
	slotId: string;
	meetingLink?: string | null;
	onDone: () => void;
}) {
	const { mutate, isPending } = useMutation(
		api.core.slot.update.mutationOptions({
			onSuccess: () => {
				refetchAPIs([
					api.core.slot.get.queryKey({ input: { id: slotId } }),
					api.core.slot.list.queryKey(),
				]);
				toast.success({ title: "Meeting link updated" });
				onDone();
			},
			onError: (error) => {
				toast.error({
					title: "Could not update meeting link",
					description: error.message,
				});
			},
		}),
	);

	const form = useForm({
		defaultValues: {
			meetingLink: meetingLink ?? undefined,
		} as z.infer<typeof meetingLinkSchema>,
		validators: {
			onSubmit: meetingLinkSchema as GetFormZod<typeof meetingLinkSchema>,
		},
		onSubmit: ({ value }) => {
			mutate({ id: slotId, meetingLink: value.meetingLink });
		},
	});

	return (
		<form
			onSubmit={(e) => {
				e.preventDefault();
				e.stopPropagation();
				form.handleSubmit();
			}}
		>
			<DialogHeader>
				<DialogTitle>Edit Meeting Link</DialogTitle>
				<DialogDescription>
					Only the meeting link of this session will be updated.
				</DialogDescription>
			</DialogHeader>
			<FieldGroup>
				<form.Field
					name="meetingLink"
					children={(field) => {
						const isInvalid =
							field.state.meta.isTouched && !field.state.meta.isValid;

						return (
							<Field data-invalid={isInvalid}>
								<FieldLabel htmlFor="meeting-link">Meeting Link</FieldLabel>
								<Input
									id="meeting-link"
									type="url"
									placeholder="https://zoom.us/j/123456789"
									value={field.state.value ?? ""}
									onBlur={field.handleBlur}
									onChange={(e) => field.handleChange(e.target.value)}
									aria-invalid={isInvalid}
									disabled={isPending}
								/>
								{isInvalid && <FieldError errors={field.state.meta.errors} />}
							</Field>
						);
					}}
				/>
			</FieldGroup>
			<DialogFooter>
				<DialogClose asChild>
					<Button type="button" variant="outline" disabled={isPending}>
						Cancel
					</Button>
				</DialogClose>
				<form.Subscribe selector={(s) => [s.canSubmit, s.isDirty]}>
					{([canSubmit, isDirty]) => (
						<Button
							type="submit"
							disabled={!canSubmit || !isDirty || isPending}
						>
							{isPending ? <Spinner /> : <SaveIcon />}
							Save
						</Button>
					)}
				</form.Subscribe>
			</DialogFooter>
		</form>
	);
}

export function EditMeetingLinkDialog({
	slotId,
	meetingLink,
	children,
}: {
	slotId: string;
	meetingLink?: string | null;
	children: React.ReactElement;
}) {
	const [open, setOpen] = useState(false);

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>{children}</DialogTrigger>
			<DialogContent>
				<EditMeetingLinkForm
					slotId={slotId}
					meetingLink={meetingLink}
					onDone={() => setOpen(false)}
				/>
			</DialogContent>
		</Dialog>
	);
}
