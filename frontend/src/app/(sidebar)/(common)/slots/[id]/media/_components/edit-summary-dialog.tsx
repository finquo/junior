"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { meetingSummarySchema } from "backend/config";
import { CircleAlertIcon, SaveIcon } from "lucide-react";
import { useState } from "react";
import { sileo as toast } from "sileo";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
	FieldDescription,
	FieldError,
	FieldLabel,
} from "@/components/ui/field";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { api, refetchAPIs } from "@/hooks/api";
import { RenderWhenRole } from "@/hooks/role";

type SummaryPath = "summary/main.json" | "summary/chunks.json";

export function EditSummaryDialog({
	id,
	index,
	path = "summary/chunks.json",
	children,
}: {
	id: string;
	index: number;
	path?: SummaryPath;
	children: React.ReactElement;
}) {
	const [open, setOpen] = useState(false);
	const [draft, setDraft] = useState<string | null>(null);
	const [validationErrors, setValidationErrors] = useState<string[]>([]);

	const { data, isPending, isError, error } = useQuery({
		...api.media.getSummary.queryOptions({
			input: { id, path },
		}),
		enabled: open,
	});

	const { mutate, isPending: isSaving } = useMutation(
		api.media.saveSummary.mutationOptions({
			onSuccess: () => {
				refetchAPIs([
					api.media.meta.queryKey({ input: { id, index } }),
					api.media.getSummary.queryKey({ input: { id, path } }),
					api.core.slot.get.queryKey({ input: { id } }),
				]);
				toast.success({ title: "Summary saved" });
				setOpen(false);
				setDraft(null);
				setValidationErrors([]);
			},
			onError: (err) => {
				toast.error({
					title: "Failed to save summary",
					description: err.message,
				});
			},
		}),
	);

	const initialText = data?.summary
		? JSON.stringify(data.summary, null, 2)
		: "";
	const editorValue = draft ?? initialText;

	const handleOpenChange = (nextOpen: boolean) => {
		setOpen(nextOpen);
		if (!nextOpen) {
			setDraft(null);
			setValidationErrors([]);
		}
	};

	const handleSave = () => {
		let parsed: unknown;
		try {
			parsed = JSON.parse(editorValue);
		} catch (err) {
			setValidationErrors([
				err instanceof Error
					? `Invalid JSON syntax: ${err.message}`
					: "Invalid JSON syntax",
			]);
			return;
		}

		const result = meetingSummarySchema.safeParse(parsed);
		if (!result.success) {
			setValidationErrors(
				result.error.issues.map(
					(issue) => `${issue.path.join(".") || "root"}: ${issue.message}`,
				),
			);
			return;
		}

		setValidationErrors([]);
		mutate({ id, path, summary: result.data });
	};

	return (
		<RenderWhenRole role={["admin", "scheduler"]}>
			<Dialog open={open} onOpenChange={handleOpenChange}>
				<DialogTrigger asChild>{children}</DialogTrigger>
				<DialogContent className="sm:max-w-2xl">
					<DialogHeader>
						<DialogTitle>Edit Summary JSON</DialogTitle>
						<DialogDescription>
							Edit {path} and validate against the summary schema before saving
							to the bucket.
						</DialogDescription>
					</DialogHeader>

					{isPending && (
						<Field>
							<FieldDescription>
								<Spinner /> Loading summary...
							</FieldDescription>
						</Field>
					)}

					{isError && (
						<Alert variant="destructive">
							<CircleAlertIcon />
							<AlertTitle>Failed to load summary</AlertTitle>
							<AlertDescription>{error.message}</AlertDescription>
						</Alert>
					)}

					{!isPending && !isError && data && (
						<Field data-invalid={validationErrors.length > 0}>
							<FieldLabel htmlFor={`summary-json-${id}`}>
								Summary JSON
							</FieldLabel>
							<ScrollArea className="h-96">
								<Textarea
									id={`summary-json-${id}`}
									value={editorValue}
									onChange={(e) => {
										setDraft(e.target.value);
										if (validationErrors.length > 0) {
											setValidationErrors([]);
										}
									}}
									aria-invalid={validationErrors.length > 0}
									spellCheck={false}
									className="min-h-96 font-mono text-xs"
								/>
							</ScrollArea>
							<FieldError
								errors={validationErrors.map((message) => ({ message }))}
							/>
						</Field>
					)}

					<DialogFooter>
						<DialogClose asChild>
							<Button variant="outline" size="sm" disabled={isSaving}>
								Cancel
							</Button>
						</DialogClose>
						<Button
							size="sm"
							disabled={isPending || isError || !data || isSaving}
							onClick={handleSave}
						>
							{isSaving ? <Spinner /> : <SaveIcon />}
							Save
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</RenderWhenRole>
	);
}
